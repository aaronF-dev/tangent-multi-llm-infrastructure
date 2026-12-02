import { cert } from "firebase-admin/app"

let db: any = null
let auth: any = null

export async function initializeFirebaseAdmin() {
  if (db && auth) return { db, auth }

  if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
    console.error("[v0] Missing Firebase credentials:", {
      hasProjectId: !!process.env.FIREBASE_PROJECT_ID,
      hasClientEmail: !!process.env.FIREBASE_CLIENT_EMAIL,
      hasPrivateKey: !!process.env.FIREBASE_PRIVATE_KEY,
    })
    return { db: null, auth: null }
  }

  try {
    const { getAuth } = await import("firebase-admin/auth")
    const { getFirestore } = await import("firebase-admin/firestore")
    const { initializeApp, getApps } = await import("firebase-admin/app")

    const apps = getApps()
    if (!apps.length) {
      initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
        }),
      })
    }

    db = getFirestore()
    auth = getAuth()
    return { db, auth }
  } catch (error) {
    console.error("[v0] Firebase Admin initialization error:", error)
    return { db: null, auth: null }
  }
}
