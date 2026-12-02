import { ALLOWED_ORIGINS } from "./config"
import { type NextRequest, NextResponse } from "next/server"

export function applyCorsHeaders(req: NextRequest, res: NextResponse) {
  const origin = req.headers.get("origin") || ""

  const isAllowed = ALLOWED_ORIGINS.some((rule) => {
    return rule instanceof RegExp ? rule.test(origin) : rule === origin
  })

  if (isAllowed) {
    res.headers.set("Access-Control-Allow-Origin", origin)
  }

  res.headers.set("Access-Control-Allow-Headers", "Content-Type, x-tangent-proxy-key, Authorization")
  res.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
  res.headers.set("Vary", "Origin")

  return res
}

export function handleCorsOptions(req: NextRequest) {
  const origin = req.headers.get("origin") || ""

  const isAllowed = ALLOWED_ORIGINS.some((rule) => {
    return rule instanceof RegExp ? rule.test(origin) : rule === origin
  })

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-tangent-proxy-key, Authorization",
    Vary: "Origin",
  }

  if (isAllowed) {
    headers["Access-Control-Allow-Origin"] = origin
  }

  return NextResponse.json({}, { headers })
}
