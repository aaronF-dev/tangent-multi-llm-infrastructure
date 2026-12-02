import { type NextRequest, NextResponse } from "next/server"
import { handleCorsOptions, applyCorsHeaders } from "@/lib/cors"
import { initializeFirebaseAdmin } from "@/lib/firebase-server"

export async function GET(request: NextRequest) {
  try {
    const proxyKey = request.nextUrl.searchParams.get("proxyKey")

    if (!proxyKey) {
      const res = NextResponse.json({ error: "Missing proxyKey" }, { status: 400 })
      return applyCorsHeaders(request, res)
    }

    const { db } = await initializeFirebaseAdmin()
    if (!db) {
      const res = NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    // Check proxy key status
    const proxyDoc = await db.collection("proxyKeys").doc(proxyKey).get()
    if (!proxyDoc.exists) {
      const res = NextResponse.json({ error: "Invalid proxy key" }, { status: 404 })
      return applyCorsHeaders(request, res)
    }

    const proxyStatus = proxyDoc.data().status
    if (proxyStatus === "connected") {
      const res = NextResponse.json({ connected: true, status: "connected" })
      return applyCorsHeaders(request, res)
    }

    // Check connection request status
    const connReqDoc = await db.collection("connectionRequests").doc(proxyKey).get()
    const connStatus = connReqDoc.exists ? connReqDoc.data().status : "none"

    const res = NextResponse.json({
      connected: proxyStatus === "connected",
      status: connStatus,
      proxyStatus,
    })
    return applyCorsHeaders(request, res)
  } catch (error: any) {
    console.error("Connection status error:", error)
    const res = NextResponse.json({ error: error.message }, { status: 500 })
    return applyCorsHeaders(request, res)
  }
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsOptions(request)
}
