import { type NextRequest, NextResponse } from "next/server"
import { handleCorsOptions, applyCorsHeaders } from "@/lib/cors"
import { initializeFirebaseAdmin } from "@/lib/firebase-server"

export async function POST(request: NextRequest) {
  try {
    const { db, auth } = await initializeFirebaseAdmin()
    if (!db || !auth) {
      const res = NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    const authHeader = request.headers.get("authorization")
    const token = authHeader?.split("Bearer ")[1]
    if (!token) {
      const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      return applyCorsHeaders(request, res)
    }

    const decodedToken = await auth.verifyIdToken(token)
    const userId = decodedToken.uid

    const { proxyKey, action } = await request.json()
    if (!proxyKey || !["accept", "reject"].includes(action)) {
      const res = NextResponse.json({ error: "Invalid request" }, { status: 400 })
      return applyCorsHeaders(request, res)
    }

    // Verify proxy key ownership
    const proxyDoc = await db.collection("proxyKeys").doc(proxyKey).get()
    if (!proxyDoc.exists || proxyDoc.data().uid !== userId) {
      const res = NextResponse.json({ error: "Unauthorized" }, { status: 403 })
      return applyCorsHeaders(request, res)
    }

    // Update connection request status
    const newStatus = action === "accept" ? "accepted" : "rejected"
    await db.collection("connectionRequests").doc(proxyKey).update({
      status: newStatus,
      respondedAt: new Date(),
    })

    // Update proxy key status if accepted
    if (action === "accept") {
      await db.collection("proxyKeys").doc(proxyKey).update({
        status: "connected",
        connectedAt: new Date(),
      })
    }

    const res = NextResponse.json({ success: true, status: newStatus })
    return applyCorsHeaders(request, res)
  } catch (error: any) {
    console.error("Accept connection error:", error)
    const res = NextResponse.json({ error: error.message }, { status: 500 })
    return applyCorsHeaders(request, res)
  }
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsOptions(request)
}
