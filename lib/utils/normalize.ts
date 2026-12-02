// Response normalization utilities for all providers
export interface NormalizedResponse {
  status: "ok" | "error"
  result?: {
    text?: string
    images?: string[]
    video?: any
    raw?: any
  }
  meta?: {
    tokens?: number
    jobId?: string
    costEstimate?: number
  }
  error?: {
    code: string
    message: string
  }
}

export function normalizeResponse(provider: string, nodeType: string, raw: any, meta?: any): NormalizedResponse {
  try {
    switch (provider) {
      case "groq":
      case "openai":
      case "openrouter":
      case "anthropic":
        return normalizeLLMResponse(raw, provider, meta)
      case "subscribe":
      case "huggingface":
        return normalizeProviderResponse(raw, nodeType, meta)
      default:
        return {
          status: "ok",
          result: { raw },
          meta,
        }
    }
  } catch (error: any) {
    return {
      status: "error",
      error: {
        code: "normalize_error",
        message: error.message,
      },
    }
  }
}

function normalizeLLMResponse(raw: any, provider: string, meta?: any): NormalizedResponse {
  if (raw.choices && raw.choices[0]?.message?.content) {
    return {
      status: "ok",
      result: {
        text: raw.choices[0].message.content,
        raw,
      },
      meta: {
        tokens: raw.usage?.total_tokens || 0,
        costEstimate: calculateCost(provider, raw.usage),
      },
    }
  }
  throw new Error("Invalid LLM response format")
}

function normalizeProviderResponse(raw: any, nodeType: string, meta?: any): NormalizedResponse {
  if (nodeType === "image") {
    if (Array.isArray(raw)) {
      return {
        status: "ok",
        result: {
          images: raw.map((r: any) => r.url || r),
          raw,
        },
        meta,
      }
    }
    if (raw.data && Array.isArray(raw.data)) {
      return {
        status: "ok",
        result: {
          images: raw.data.map((d: any) => d.url || d),
          raw,
        },
        meta,
      }
    }
    if (raw.url) {
      return {
        status: "ok",
        result: { images: [raw.url], raw },
        meta,
      }
    }
  }

  if (nodeType === "video" && raw.job_id) {
    return {
      status: "ok",
      result: { video: raw, raw },
      meta: { jobId: raw.job_id },
    }
  }

  return {
    status: "ok",
    result: { raw },
    meta,
  }
}

function calculateCost(provider: string, usage: any): number {
  if (!usage) return 0
  const inputTokens = usage.prompt_tokens || 0
  const outputTokens = usage.completion_tokens || 0

  const costs: Record<string, [number, number]> = {
    groq: [0, 0], // Groq is free
    openai: [0.0005, 0.0015], // $0.5/$1.5 per 1M tokens
    openrouter: [0.0001, 0.0002], // Variable, approximate
    anthropic: [0.0008, 0.0024],
  }

  const [inputCost, outputCost] = costs[provider] || [0, 0]
  return (inputTokens * inputCost + outputTokens * outputCost) / 1000000
}
