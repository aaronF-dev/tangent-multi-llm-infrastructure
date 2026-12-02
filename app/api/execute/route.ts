import { type NextRequest, NextResponse } from "next/server"
import { initializeFirebaseAdmin } from "@/lib/firebase-server"
import { decryptApiKey } from "@/lib/utils/crypt"
import { callGroq } from "@/lib/providers/groq"
import { callOpenRouter } from "@/lib/providers/openrouter"
import { callOpenAI } from "@/lib/providers/openai"
import { callAnthropic } from "@/lib/providers/anthropic"
import { callHuggingFace } from "@/lib/providers/huggingface"
import { callSubscribe } from "@/lib/providers/subscribe"
import { generateId } from "@/lib/utils/id"

const CORS_ORIGINS = (process.env.CORS_ALLOWED_ORIGINS || "http://localhost:3000").split(",")
const AES_SECRET = process.env.AES_SECRET || process.env.AES_ENCRYPTION_KEY || "default-secret"

export async function POST(request: NextRequest) {
  try {
    // CORS check
    const origin = request.headers.get("origin")
    if (origin && !CORS_ORIGINS.includes(origin.trim())) {
      return NextResponse.json({ error: "CORS policy violation" }, { status: 403 })
    }

    const { db } = await initializeFirebaseAdmin()
    if (!db) {
      return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
    }

    // Get proxy key from header or body
    const proxyKey = request.headers.get("x-tangent-proxy-key") || (await request.json()).proxyKey
    if (!proxyKey) {
      return NextResponse.json({ error: "Missing x-tangent-proxy-key header" }, { status: 401 })
    }

    // Validate proxy key
    const proxyDoc = await db.collection("proxyKeys").doc(proxyKey).get()
    if (!proxyDoc.exists || proxyDoc.data().status !== "connected") {
      return NextResponse.json({ error: "Invalid or disconnected proxy key" }, { status: 403 })
    }

    const userId = proxyDoc.data().uid
    const body = await request.json()
    const { provider, modelId, nodeType, payload } = body

    if (!provider || !modelId || !nodeType) {
      return NextResponse.json({ error: "Missing required fields: provider, modelId, nodeType" }, { status: 400 })
    }

    // Fetch user credentials
    const credDocs = await db
      .collection("users")
      .doc(userId)
      .collection("credentials")
      .where("provider", "==", provider)
      .limit(1)
      .get()

    if (credDocs.empty) {
      return NextResponse.json({ error: "missing_credential" }, { status: 403 })
    }

    const credData = credDocs.docs[0].data()
    const credId = credDocs.docs[0].id

    // Decrypt API key
    let apiKey: string
    try {
      apiKey = decryptApiKey(credData.encryptedKey, AES_SECRET, credData.iv)
    } catch (decryptError: any) {
      console.error("Decryption failed:", decryptError)
      return NextResponse.json({ error: "Failed to decrypt credential" }, { status: 500 })
    }

    // Call appropriate provider
    let result: any
    switch (provider) {
      case "groq":
        result = await callGroq(apiKey, modelId, nodeType, payload)
        break
      case "openrouter":
        result = await callOpenRouter(apiKey, modelId, nodeType, payload)
        break
      case "openai":
        result = await callOpenAI(apiKey, modelId, nodeType, payload)
        break
      case "anthropic":
        result = await callAnthropic(apiKey, modelId, nodeType, payload)
        break
      case "huggingface":
        result = await callHuggingFace(apiKey, modelId, nodeType, payload)
        break
      case "subscribe":
        result = await callSubscribe(apiKey, modelId, nodeType, payload)
        break
      default:
        return NextResponse.json({ error: "Unknown provider" }, { status: 400 })
    }

    if (result.status === "error") {
      return NextResponse.json(result, { status: 400 })
    }

    // Log usage event
    const runId = generateId()
    await db.collection("usage_events").add({
      userId,
      credId,
      provider,
      modelId,
      nodeType,
      tokens: result.meta?.tokens || 0,
      costEstimate: result.meta?.costEstimate || 0,
      timestamp: new Date(),
      runId,
      proxyKey,
    })

    // Save run log
    await db.collection("runs").doc(runId).set({
      userId,
      provider,
      modelId,
      nodeType,
      result,
      createdAt: new Date(),
      proxyKey,
    })

    // Update proxy key last used
    await db.collection("proxyKeys").doc(proxyKey).update({
      lastUsedAt: new Date(),
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error("Execute error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function OPTIONS() {
  return NextResponse.json(
    {},
    {
      headers: {
        "Access-Control-Allow-Origin": process.env.CORS_ALLOWED_ORIGINS || "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, x-tangent-proxy-key",
      },
    },
  )
}
