// Anthropic provider handler
import { type NormalizedResponse, normalizeResponse } from "@/lib/utils/normalize"

export async function callAnthropic(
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
        message: "Anthropic only supports LLM node type",
      },
    }
  }

  try {
    const messages = payload.messages || [{ role: "user", content: payload.prompt }]

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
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
      throw new Error(`Anthropic API error: ${response.statusText}`)
    }

    const raw = await response.json()
    return normalizeResponse("anthropic", nodeType, raw)
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "anthropic_error",
        message: error.message,
      },
    }
  }
}
