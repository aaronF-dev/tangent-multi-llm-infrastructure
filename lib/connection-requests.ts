import { db } from "@/lib/firebase"
import { collection, doc, setDoc, getDocs, query, where, Timestamp, onSnapshot, getDoc } from "firebase/firestore"

export async function requestConnection(proxyKey: string): Promise<void> {
  try {
    await setDoc(doc(db, "connectionRequests", proxyKey), {
      requester: "tangent-main",
      status: "pending",
      timestamp: Timestamp.now(),
    })
  } catch (error) {
    console.error("Error requesting connection:", error)
    throw error
  }
}

export async function getConnectionRequests(userId: string): Promise<any[]> {
  try {
    // Get all proxy keys for this user
    const proxyKeysQuery = query(collection(db, "proxyKeys"), where("uid", "==", userId))
    const proxyKeysDocs = await getDocs(proxyKeysQuery)
    const proxyKeyIds = proxyKeysDocs.docs.map((doc) => doc.id)

    if (proxyKeyIds.length === 0) {
      return []
    }

    // Get connection requests for these proxy keys
    const connectionRequestsList: any[] = []

    for (const proxyKeyId of proxyKeyIds) {
      const docSnap = await getDoc(doc(db, "connectionRequests", proxyKeyId))
      if (docSnap.exists()) {
        connectionRequestsList.push({
          id: docSnap.id,
          ...docSnap.data(),
          timestamp: docSnap.data().timestamp?.toDate(),
        })
      }
    }

    return connectionRequestsList
  } catch (error) {
    console.error("Error fetching connection requests:", error)
    throw error
  }
}

export function listenForConnectionRequests(userId: string, callback: (requests: any[]) => void): () => void {
  try {
    // Get user's proxy keys and set up real-time listeners
    const proxyKeysQuery = query(collection(db, "proxyKeys"), where("uid", "==", userId))

    let unsubscribers: (() => void)[] = []

    const unsubscribeProxyKeys = onSnapshot(proxyKeysQuery, (snapshot) => {
      // Clear old listeners
      unsubscribers.forEach((unsub) => unsub())
      unsubscribers = []

      // Set up listeners for each proxy key's connection requests
      snapshot.docs.forEach((doc) => {
        const proxyKeyId = doc.id
        const connRequestUnsub = onSnapshot(doc(db, "connectionRequests", proxyKeyId), (connDoc) => {
          if (connDoc.exists()) {
            // Get all pending requests and call the callback
            getConnectionRequests(userId).then((requests) => {
              callback(requests)
            })
          }
        })

        unsubscribers.push(connRequestUnsub)
      })
    })

    // Return a cleanup function
    return () => {
      unsubscribeProxyKeys()
      unsubscribers.forEach((unsub) => unsub())
    }
  } catch (error) {
    console.error("Error setting up connection request listener:", error)
    return () => {}
  }
}

export async function acceptConnection(proxyKey: string): Promise<void> {
  try {
    // Update proxy key status
    await setDoc(
      doc(db, "proxyKeys", proxyKey),
      {
        status: "connected",
        connectedTo: "tangent-main",
      },
      { merge: true },
    )

    // Update connection request status
    await setDoc(
      doc(db, "connectionRequests", proxyKey),
      {
        status: "accepted",
      },
      { merge: true },
    )
  } catch (error) {
    console.error("Error accepting connection:", error)
    throw error
  }
}

export async function rejectConnection(proxyKey: string): Promise<void> {
  try {
    await setDoc(
      doc(db, "connectionRequests", proxyKey),
      {
        status: "rejected",
      },
      { merge: true },
    )
  } catch (error) {
    console.error("Error rejecting connection:", error)
    throw error
  }
}
