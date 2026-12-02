// Groq LLM provider handler
import { type NormalizedResponse, normalizeResponse } from "@/lib/utils/normalize"

export async function callGroq(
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
        message: "Groq only supports LLM node type",
      },
    }
  }

  try {
    const messages = payload.messages || [{ role: "user", content: payload.prompt }]

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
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
    return normalizeResponse("groq", nodeType, raw)
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "groq_error",
        message: error.message,
      },
    }
  }
}
