let app: any = null
let auth: any = null
let db: any = null

const firebaseConfig = {
  apiKey: "AIzaSyAC-LAKxVlBd_GeK19ZEt80xS1yGFwgPss",
  authDomain: "tangent-api.firebaseapp.com",
  projectId: "tangent-api",
  storageBucket: "tangent-api.firebasestorage.app",
  messagingSenderId: "350177839112",
  appId: "1:350177839112:web:825881d18aa5d36018a9bd",
  measurementId: "G-HKQL0R909L",
}

export async function initFirebase() {
  if (app) return { app, auth, db }

  try {
    const { initializeApp, getApps } = await import("firebase/app")
    const { getAuth } = await import("firebase/auth")
    const { getFirestore } = await import("firebase/firestore")

    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
    auth = getAuth(app)
    db = getFirestore(app)

    return { app, auth, db }
  } catch (error) {
    console.error("[v0] Firebase initialization failed:", error)
    throw error
  }
}

export function getFirebaseInstances() {
  if (!app || !auth || !db) {
    throw new Error("Firebase not initialized. Call initFirebase() first.")
  }
  return { app, auth, db }
}

export { auth, db }
