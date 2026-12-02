"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

export function LoginForm() {
  const router = useRouter()
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    setIsReady(true)
  }, [])

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const { initFirebase } = await import("@/lib/firebase")
      const { auth } = await initFirebase()

      const { signInWithEmailAndPassword, createUserWithEmailAndPassword } = await import("firebase/auth")

      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password)
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
      router.push("/dashboard")
    } catch (err: any) {
      console.error("[v0] Auth error:", err)
      setError(err.message || "Authentication failed")
    } finally {
      setLoading(false)
    }
  }

  if (!isReady) return null

  return (
    <div className="section">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-16">
          <h1 className="text-6xl mb-4">TANGENT</h1>
          <h2 className="text-2xl font-light text-dark-gray mb-2">API Playground</h2>
          <p className="text-dark-gray">Secure API key management & universal model calling</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-6">
          <div>
            <label className="block text-sm font-bold mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="p-4 bg-safety-orange/10 border-l-4 border-safety-orange text-onyx rounded">{error}</div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Processing..." : isSignUp ? "Sign Up" : "Sign In"}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-dark-gray mb-4">{isSignUp ? "Already have an account?" : "Don't have an account?"}</p>
          <button onClick={() => setIsSignUp(!isSignUp)} className="btn-secondary w-full">
            {isSignUp ? "Sign In Instead" : "Create Account"}
          </button>
        </div>
      </div>
    </div>
  )
}
