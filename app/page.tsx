"use client"

import { useEffect, useState } from "react"
import { LoginForm } from "@/components/login-form"
import { CursorMask } from "@/components/cursor-mask"
import { FourCornerFrame } from "@/components/four-corner-frame"

export default function Home() {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Small delay to ensure hydration
    setIsLoading(false)
  }, [])

  if (isLoading) return null

  return (
    <main className="min-h-screen bg-gallery-white">
      <CursorMask />
      <FourCornerFrame />
      <div className="grid-frame" />
      <LoginForm />
    </main>
  )
}
