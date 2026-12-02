import { type NextRequest, NextResponse } from "next/server"
import { handleCorsOptions, applyCorsHeaders } from "@/lib/cors"
import { initializeFirebaseAdmin } from "@/lib/firebase-server"
import { decryptApiKey } from "@/lib/utils/crypt"
import { callOpenAI } from "@/lib/providers/openai"
import { callSubscribe } from "@/lib/providers/subscribe"
import { generateId } from "@/lib/utils/id"

const AES_SECRET = process.env.AES_SECRET || process.env.AES_ENCRYPTION_KEY || "default-secret"

export async function POST(request: NextRequest) {
  try {
    const { db } = await initializeFirebaseAdmin()
    if (!db) {
      const res = NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    // Get proxy key from header
    const proxyKey = request.headers.get("x-tangent-proxy-key")
    if (!proxyKey) {
      const res = NextResponse.json({ error: "Missing x-tangent-proxy-key header" }, { status: 401 })
      return applyCorsHeaders(request, res)
    }

    // Validate proxy key exists and is active
    const proxyDoc = await db.collection("proxyKeys").doc(proxyKey).get()
    if (!proxyDoc.exists() || proxyDoc.data().status === "revoked") {
      const res = NextResponse.json({ error: "Invalid or revoked proxy key" }, { status: 403 })
      return applyCorsHeaders(request, res)
    }

    const proxyData = proxyDoc.data()
    const userId = proxyData.uid
    const provider = proxyData.provider

    const body = await request.json()
    const { model, prompt, size = "1024x1024", quality = "standard", n = 1 } = body

    if (!model || !prompt) {
      const res = NextResponse.json({ error: "Missing model or prompt" }, { status: 400 })
      return applyCorsHeaders(request, res)
    }

    // Fetch encrypted credential
    const credDoc = await db.collection("users").doc(userId).collection("credentials").doc(proxyKey).get()

    if (!credDoc.exists()) {
      const res = NextResponse.json({ error: "Credential not found" }, { status: 404 })
      return applyCorsHeaders(request, res)
    }

    const credData = credDoc.data()
    const apiKey = decryptApiKey(credData.encryptedKey, AES_SECRET, credData.iv)

    // Call provider with real API key
    let result: any

    switch (provider) {
      case "openai":
        result = await callOpenAI(apiKey, model, "image", {
          prompt,
          size,
          quality,
          n,
        })
        break
      case "subscribe":
        result = await callSubscribe(apiKey, model, "image", {
          prompt,
          size,
          quality,
          n,
        })
        break
      default:
        const res = NextResponse.json(
          { error: `Image generation not supported for provider: ${provider}` },
          { status: 400 },
        )
        return applyCorsHeaders(request, res)
    }

    // Log the API call for usage tracking
    const runId = generateId()
    await db.collection("usage_events").add({
      userId,
      proxyKey,
      provider,
      model,
      nodeType: "image",
      tokens: 0,
      costEstimate: result.meta?.costEstimate || 0,
      timestamp: new Date(),
      runId,
    })

    // Update proxy key last used timestamp
    await db.collection("proxyKeys").doc(proxyKey).update({
      lastUsedAt: new Date(),
    })

    const res = NextResponse.json(result)
    return applyCorsHeaders(request, res)
  } catch (error: any) {
    console.error("[v0] Proxy image error:", error)
    const res = NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
    return applyCorsHeaders(request, res)
  }
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsOptions(request)
}
