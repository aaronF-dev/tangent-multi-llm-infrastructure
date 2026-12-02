"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { onAuthStateChanged } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { ModelPlayground } from "@/components/model-playground"
import { CursorMask } from "@/components/cursor-mask"
import { FourCornerFrame } from "@/components/four-corner-frame"

export default function PlaygroundPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser)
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
            <h1 className="text-6xl mb-2">Playground</h1>
            <p className="text-dark-gray">Test any LLM, image, or video model</p>
          </div>

          <ModelPlayground token={user?.accessToken} />
        </div>
      </div>
    </main>
  )
}
