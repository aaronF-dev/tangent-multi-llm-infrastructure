"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { onAuthStateChanged } from "firebase/auth"
import { collection, query, where, getDocs, orderBy } from "firebase/firestore"
import { auth, db } from "@/lib/firebase"
import { ApiCallHistory } from "@/components/api-call-history"
import { CursorMask } from "@/components/cursor-mask"
import { FourCornerFrame } from "@/components/four-corner-frame"

export default function HistoryPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser)

        const q = query(collection(db, "history"), where("userId", "==", currentUser.uid), orderBy("timestamp", "desc"))
        const snapshot = await getDocs(q)
        setHistory(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })))
        setLoading(false)
      } else {
        router.push("/")
      }
    })

    return () => unsubscribe()
  }, [router])

  if (loading) return null

  return (
    <main className="min-h-screen bg-gallery-white">
      <CursorMask />
      <FourCornerFrame />
      <div className="grid-frame" />

      <div className="section">
        <div className="w-full max-w-6xl mx-auto">
          <div className="mb-12">
            <h1 className="text-6xl mb-2">API Call History</h1>
            <p className="text-dark-gray">Track your model API calls</p>
          </div>

          <ApiCallHistory items={history} />
        </div>
      </div>
    </main>
  )
}
