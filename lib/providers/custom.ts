import type { NormalizedResponse } from "@/lib/utils/normalize"

export async function callCustom(
  apiKey: string,
  modelId: string,
  nodeType: string,
  payload: any,
  baseUrl: string,
): Promise<NormalizedResponse> {
  try {
    if (!baseUrl) {
      return {
        status: "error",
        error: {
          code: "missing_base_url",
          message: "Custom provider requires baseUrl in credentials",
        },
      }
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: modelId,
        messages: payload.messages || [{ role: "user", content: payload.prompt }],
        max_tokens: payload.max_tokens || 2048,
        temperature: payload.temperature || 0.7,
      }),
      signal: AbortSignal.timeout(30000),
    })

    if (!response.ok) {
      throw new Error(`Custom API error: ${response.statusText}`)
    }

    const raw = await response.json()
    return {
      status: "ok",
      result: {
        text: raw.choices?.[0]?.message?.content || raw,
        raw,
      },
    }
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "custom_error",
        message: error.message,
      },
    }
  }
}
