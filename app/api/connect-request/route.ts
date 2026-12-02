import { type NextRequest, NextResponse } from "next/server"
import { handleCorsOptions, applyCorsHeaders } from "@/lib/cors"
import { initializeFirebaseAdmin } from "@/lib/firebase-server"

export async function POST(request: NextRequest) {
  try {
    const { db } = await initializeFirebaseAdmin()
    if (!db) {
      const res = NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    const { proxyKey, clientAppId, requesterUid } = await request.json()

    if (!proxyKey) {
      const res = NextResponse.json({ error: "Missing proxyKey" }, { status: 400 })
      return applyCorsHeaders(request, res)
    }

    const proxyDoc = await db.collection("proxyKeys").doc(proxyKey).get()
    if (!proxyDoc.exists) {
      const res = NextResponse.json({ error: "Invalid proxy key" }, { status: 404 })
      return applyCorsHeaders(request, res)
    }

    const proxyData = proxyDoc.data()
    if (proxyData?.status === "revoked") {
      const res = NextResponse.json({ error: "Proxy key is revoked" }, { status: 403 })
      return applyCorsHeaders(request, res)
    }

    const timestamp = Date.now()
    await db
      .collection("connectionRequests")
      .doc(proxyKey)
      .set({
        requester: clientAppId || "tangent",
        requesterUid: requesterUid,
        status: "pending",
        createdAt: new Date(timestamp),
        timestamp: timestamp,
        updatedAt: new Date(timestamp),
      })

    console.log("[v0] Connection request created:", proxyKey)

    const res = NextResponse.json({
      success: true,
      status: "pending",
      message: "Connection request sent. Waiting for approval...",
    })
    return applyCorsHeaders(request, res)
  } catch (error: any) {
    console.error("[v0] Connect request error:", error)
    const res = NextResponse.json({ error: error.message }, { status: 500 })
    return applyCorsHeaders(request, res)
  }
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsOptions(request)
}
