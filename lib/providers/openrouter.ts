// OpenRouter provider handler
import { type NormalizedResponse, normalizeResponse } from "@/lib/utils/normalize"

export async function callOpenRouter(
  apiKey: string,
  modelId: string,
  nodeType: string,
  payload: any,
): Promise<NormalizedResponse> {
  if (nodeType !== "llm") {
    return {
      status: "error",
      error: {
        code: "invalid_node_type",
        message: "OpenRouter only supports LLM node type",
      },
    }
  }

  try {
    const messages = payload.messages || [{ role: "user", content: payload.prompt }]

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
      },
      body: JSON.stringify({
        model: modelId,
        messages,
        max_tokens: payload.max_tokens || 2048,
        temperature: payload.temperature || 0.7,
      }),
      signal: AbortSignal.timeout(30000),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: response.statusText } }))
      throw new Error(error.error?.message || response.statusText)
    }

    const raw = await response.json()
    return normalizeResponse("openrouter", nodeType, raw)
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "openrouter_error",
        message: error.message,
      },
    }
  }
}
