import { type NextRequest, NextResponse } from "next/server"
import { handleCorsOptions, applyCorsHeaders } from "@/lib/cors"
import { initializeFirebaseAdmin } from "@/lib/firebase-server"
import { encryptApiKey } from "@/lib/utils/crypt"
import { generateProxyKey } from "@/lib/proxy-keys"

const AES_SECRET = process.env.AES_SECRET || process.env.AES_ENCRYPTION_KEY || ""

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Save key endpoint called")

    if (!AES_SECRET || AES_SECRET.length < 16) {
      console.error("[v0] AES_SECRET is not properly configured:", { length: AES_SECRET.length })
      const res = NextResponse.json(
        { error: "Server configuration error: AES_SECRET not set or too short" },
        { status: 500 },
      )
      return applyCorsHeaders(request, res)
    }

    const { db, auth } = await initializeFirebaseAdmin()
    if (!db || !auth) {
      console.error("[v0] Firebase not initialized")
      const res = NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    const authHeader = request.headers.get("authorization")
    const token = authHeader?.split("Bearer ")[1]

    if (!token) {
      console.error("[v0] No auth token provided")
      const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      return applyCorsHeaders(request, res)
    }

    let decodedToken
    try {
      decodedToken = await auth.verifyIdToken(token)
    } catch (error: any) {
      console.error("[v0] Token verification failed:", error.message)
      const res = NextResponse.json({ error: "Invalid token" }, { status: 401 })
      return applyCorsHeaders(request, res)
    }

    const userId = decodedToken.uid

    let body
    try {
      body = await request.json()
    } catch (error: any) {
      console.error("[v0] Invalid JSON body:", error.message)
      const res = NextResponse.json({ error: "Invalid request body" }, { status: 400 })
      return applyCorsHeaders(request, res)
    }

    const { realApiKey, provider } = body

    if (!realApiKey || !provider) {
      console.error("[v0] Missing required fields:", { hasKey: !!realApiKey, hasProvider: !!provider })
      const res = NextResponse.json({ error: "Missing realApiKey or provider" }, { status: 400 })
      return applyCorsHeaders(request, res)
    }

    let encrypted, iv
    try {
      const result = encryptApiKey(realApiKey, AES_SECRET)
      encrypted = result.encrypted
      iv = result.iv
      console.log("[v0] Encryption successful")
    } catch (error: any) {
      console.error("[v0] Encryption failed:", error.message, error.stack)
      const res = NextResponse.json({ error: "Failed to encrypt API key: " + error.message }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    // Generate proxy key
    const proxyKey = await generateProxyKey()
    console.log("[v0] Generated proxy key:", proxyKey)

    try {
      console.log("[v0] Writing credentials to Firestore...")

      // Store credential in subcollection
      await db.collection("users").doc(userId).collection("credentials").doc(proxyKey).set({
        proxyKey,
        provider,
        encryptedKey: encrypted,
        iv,
        status: "active",
        createdAt: new Date(),
        updatedAt: new Date(),
        lastUsedAt: null,
      })

      console.log("[v0] Credentials written, storing proxy key metadata...")

      // Store proxy key metadata
      await db.collection("proxyKeys").doc(proxyKey).set({
        uid: userId,
        provider,
        status: "active",
        createdAt: new Date(),
        updatedAt: new Date(),
        connectedTo: null,
      })

      console.log("[v0] API key saved successfully:", { proxyKey, provider, uid: userId })
    } catch (error: any) {
      console.error("[v0] Firestore write failed:", error.message, error.code, error.stack)
      const res = NextResponse.json({ error: `Database error: ${error.message}` }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    const res = NextResponse.json({
      success: true,
      proxyKey,
      message: "API key saved and proxy key generated",
    })
    return applyCorsHeaders(request, res)
  } catch (error: any) {
    console.error("[v0] Unexpected error in save-key:", error)
    const res = NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
    return applyCorsHeaders(request, res)
  }
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsOptions(request)
}
