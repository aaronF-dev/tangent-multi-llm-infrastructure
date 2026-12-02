import { db } from "@/lib/firebase"
import { collection, doc, getDoc, setDoc, getDocs, query, where, Timestamp } from "firebase/firestore"
import { randomBytes } from "crypto"

export async function generateProxyKey(): Promise<string> {
  const randomPart = randomBytes(16).toString("hex").slice(0, 32)
  return `tpkg_${randomPart}`
}

export async function createProxyKey(userId: string): Promise<string> {
  try {
    const proxyKey = await generateProxyKey()

    await setDoc(doc(db, "proxyKeys", proxyKey), {
      uid: userId,
      status: "pending",
      createdAt: Timestamp.now(),
      connectedTo: null,
    })

    return proxyKey
  } catch (error) {
    console.error("Error creating proxy key:", error)
    throw error
  }
}

export async function getProxyKeys(userId: string): Promise<any[]> {
  try {
    const q = query(collection(db, "proxyKeys"), where("uid", "==", userId))
    const querySnapshot = await getDocs(q)

    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate(),
    }))
  } catch (error) {
    console.error("Error fetching proxy keys:", error)
    throw error
  }
}

export async function revokeProxyKey(proxyKey: string): Promise<void> {
  try {
    await setDoc(
      doc(db, "proxyKeys", proxyKey),
      {
        status: "revoked",
      },
      { merge: true },
    )
  } catch (error) {
    console.error("Error revoking proxy key:", error)
    throw error
  }
}

export async function checkConnectionStatus(proxyKey: string): Promise<boolean> {
  try {
    const docSnap = await getDoc(doc(db, "proxyKeys", proxyKey))

    if (!docSnap.exists()) {
      return false
    }

    return docSnap.data().status === "connected"
  } catch (error) {
    console.error("Error checking connection status:", error)
    return false
  }
}
