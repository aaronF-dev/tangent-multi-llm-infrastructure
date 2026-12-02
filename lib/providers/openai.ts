// OpenAI provider handler
import { type NormalizedResponse, normalizeResponse } from "@/lib/utils/normalize"

export async function callOpenAI(
  apiKey: string,
  modelId: string,
  nodeType: string,
  payload: any,
): Promise<NormalizedResponse> {
  if (nodeType === "image") {
    return callOpenAIImage(apiKey, modelId, payload)
  }

  if (nodeType !== "llm") {
    return {
      status: "error",
      error: {
        code: "invalid_node_type",
        message: "OpenAI supports LLM and image node types",
      },
    }
  }

  try {
    const messages = payload.messages || [{ role: "user", content: payload.prompt }]

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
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
      throw new Error(`OpenAI API error: ${response.statusText}`)
    }

    const raw = await response.json()
    return normalizeResponse("openai", nodeType, raw)
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "openai_error",
        message: error.message,
      },
    }
  }
}

async function callOpenAIImage(apiKey: string, modelId: string, payload: any): Promise<NormalizedResponse> {
  try {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: modelId,
        prompt: payload.prompt,
        n: payload.n || 1,
        size: payload.size || "1024x1024",
      }),
      signal: AbortSignal.timeout(60000),
    })

    if (!response.ok) {
      throw new Error(`OpenAI Image API error: ${response.statusText}`)
    }

    const raw = await response.json()
    return normalizeResponse("openai", "image", raw)
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "openai_image_error",
        message: error.message,
      },
    }
  }
}
