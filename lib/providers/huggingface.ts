// HuggingFace provider handler
import { type NormalizedResponse, normalizeResponse } from "@/lib/utils/normalize"

export async function callHuggingFace(
  apiKey: string,
  modelId: string,
  nodeType: string,
  payload: any,
): Promise<NormalizedResponse> {
  try {
    const input = payload.inputs || payload.prompt
    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    }

    const response = await fetch(`https://api-inference.huggingface.co/models/${modelId}`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        inputs: input,
        parameters: payload.parameters || { max_length: 1024 },
      }),
      signal: AbortSignal.timeout(60000),
    })

    if (!response.ok) {
      throw new Error(`HuggingFace API error: ${response.statusText}`)
    }

    const raw = await response.json()
    return normalizeResponse("huggingface", nodeType, raw)
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "huggingface_error",
        message: error.message,
      },
    }
  }
}
