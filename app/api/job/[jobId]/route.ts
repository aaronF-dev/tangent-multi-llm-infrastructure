import { type NextRequest, NextResponse } from "next/server"
import { handleCorsOptions, applyCorsHeaders } from "@/lib/cors"
import { initializeFirebaseAdmin } from "@/lib/firebase-server"

export async function GET(request: NextRequest, { params }: { params: { jobId: string } }) {
  try {
    const jobId = params.jobId
    const proxyKey = request.headers.get("x-tangent-proxy-key")

    if (!proxyKey) {
      const res = NextResponse.json({ error: "Missing proxy key" }, { status: 401 })
      return applyCorsHeaders(request, res)
    }

    const { db } = await initializeFirebaseAdmin()
    if (!db) {
      const res = NextResponse.json({ error: "Firebase not initialized" }, { status: 500 })
      return applyCorsHeaders(request, res)
    }

    // Get the run document with this job ID
    const runsSnapshot = await db.collection("runs").where("meta.jobId", "==", jobId).limit(1).get()

    if (runsSnapshot.empty) {
      const res = NextResponse.json({ error: "Job not found" }, { status: 404 })
      return applyCorsHeaders(request, res)
    }

    const runData = runsSnapshot.docs[0].data()

    const res = NextResponse.json({
      jobId,
      status: runData.status || "processing",
      result: runData.result,
      meta: runData.meta,
    })
    return applyCorsHeaders(request, res)
  } catch (error: any) {
    console.error("Job status error:", error)
    const res = NextResponse.json({ error: error.message }, { status: 500 })
    return applyCorsHeaders(request, res)
  }
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsOptions(request)
}
