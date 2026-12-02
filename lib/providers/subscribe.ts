// Subscribe.dev provider handler
import { type NormalizedResponse, normalizeResponse } from "@/lib/utils/normalize"

export async function callSubscribe(
  apiKey: string,
  modelId: string,
  nodeType: string,
  payload: any,
): Promise<NormalizedResponse> {
  try {
    if (nodeType === "llm") {
      return callSubscribeLLM(apiKey, modelId, payload)
    }

    if (nodeType === "image") {
      return callSubscribeImage(apiKey, modelId, payload)
    }

    return {
      status: "error",
      error: {
        code: "invalid_node_type",
        message: "Subscribe supports LLM and image node types",
      },
    }
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "subscribe_error",
        message: error.message,
      },
    }
  }
}

async function callSubscribeLLM(apiKey: string, modelId: string, payload: any): Promise<NormalizedResponse> {
  try {
    const messages = payload.messages || [{ role: "user", content: payload.prompt }]

    const response = await fetch("https://api.subscribe.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "x-subscribe-api-key": apiKey,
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
      throw new Error(`Subscribe API error: ${response.statusText}`)
    }

    const raw = await response.json()
    return normalizeResponse("subscribe", "llm", raw)
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "subscribe_llm_error",
        message: error.message,
      },
    }
  }
}

async function callSubscribeImage(apiKey: string, modelId: string, payload: any): Promise<NormalizedResponse> {
  try {
    const response = await fetch("https://api.subscribe.dev/v1/images/generations", {
      method: "POST",
      headers: {
        "x-subscribe-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: modelId,
        prompt: payload.prompt,
        num_outputs: payload.num_outputs || 1,
        image_size: payload.image_size || "1024x1024",
      }),
      signal: AbortSignal.timeout(60000),
    })

    if (!response.ok) {
      throw new Error(`Subscribe Image API error: ${response.statusText}`)
    }

    const raw = await response.json()
    return normalizeResponse("subscribe", "image", raw)
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "subscribe_image_error",
        message: error.message,
      },
    }
  }
}
