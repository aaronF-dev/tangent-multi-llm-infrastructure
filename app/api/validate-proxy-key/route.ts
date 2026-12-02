import { type NextRequest, NextResponse } from "next/server"
import { handleCorsOptions, applyCorsHeaders } from "@/lib/cors"
import { initializeFirebaseAdmin } from "@/lib/firebase-server"

export async function GET(request: NextRequest) {
  try {
    const proxyKey = request.nextUrl.searchParams.get("key")

    if (!proxyKey) {
      const res = NextResponse.json({ error: "Missing key parameter" }, { status: 400 })
      return applyCorsHeaders(request, res)
    }

    const { db } = await initializeFirebaseAdmin()
    if (!db) {
      const res = NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    // Check if proxy key exists and is active
    const proxyDoc = await db.collection("proxyKeys").doc(proxyKey).get()

    if (!proxyDoc.exists()) {
      const res = NextResponse.json({
        valid: false,
        status: "not_found",
      })
      return applyCorsHeaders(request, res)
    }

    const proxyData = proxyDoc.data()
    const isValid = proxyData.status !== "revoked"

    const res = NextResponse.json({
      valid: isValid,
      status: proxyData.status,
      provider: proxyData.provider,
      createdAt: proxyData.createdAt,
      lastUsedAt: proxyData.lastUsedAt,
    })
    return applyCorsHeaders(request, res)
  } catch (error: any) {
    console.error("[v0] Validate proxy key error:", error)
    const res = NextResponse.json({ error: error.message }, { status: 500 })
    return applyCorsHeaders(request, res)
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { key } = body

    if (!key) {
      const res = NextResponse.json({ error: "Missing key in body" }, { status: 400 })
      return applyCorsHeaders(request, res)
    }

    const { db } = await initializeFirebaseAdmin()
    if (!db) {
      const res = NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    // Check if proxy key exists and is active
    const proxyDoc = await db.collection("proxyKeys").doc(key).get()

    if (!proxyDoc.exists()) {
      const res = NextResponse.json({
        valid: false,
        status: "not_found",
      })
      return applyCorsHeaders(request, res)
    }

    const proxyData = proxyDoc.data()
    const isValid = proxyData.status !== "revoked"

    // Update last accessed time
    if (isValid) {
      await db.collection("proxyKeys").doc(key).update({
        lastAccessedAt: new Date(),
      })
    }

    const res = NextResponse.json({
      valid: isValid,
      status: proxyData.status,
      provider: proxyData.provider,
      createdAt: proxyData.createdAt,
      lastUsedAt: proxyData.lastUsedAt,
    })
    return applyCorsHeaders(request, res)
  } catch (error: any) {
    console.error("[v0] Validate proxy key error:", error)
    const res = NextResponse.json({ error: error.message }, { status: 500 })
    return applyCorsHeaders(request, res)
  }
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsOptions(request)
}
