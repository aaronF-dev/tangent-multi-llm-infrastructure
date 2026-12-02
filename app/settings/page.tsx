"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { onAuthStateChanged, signOut, updatePassword } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { CursorMask } from "@/components/cursor-mask"
import { FourCornerFrame } from "@/components/four-corner-frame"

export default function SettingsPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [newPassword, setNewPassword] = useState("")
  const [message, setMessage] = useState("")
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

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPassword) {
      setMessage("Please enter a new password")
      return
    }

    try {
      await updatePassword(user, newPassword)
      setMessage("Password updated successfully")
      setNewPassword("")
      setTimeout(() => setMessage(""), 3000)
    } catch (error: any) {
      setMessage(`Error: ${error.message}`)
    }
  }

  const handleLogout = async () => {
    await signOut(auth)
    router.push("/")
  }

  if (loading) return null

  return (
    <main className="min-h-screen bg-gallery-white">
      <CursorMask />
      <FourCornerFrame />
      <div className="grid-frame" />

      <div className="section">
        <div className="w-full max-w-2xl mx-auto space-y-12">
          <div className="mb-12">
            <h1 className="text-6xl mb-2">Settings</h1>
            <p className="text-dark-gray">Manage your account and security</p>
          </div>

          <div className="border-2 border-safety-orange rounded-lg p-8 bg-safety-orange/5">
            <h3 className="font-bold mb-2">Proxy Key System</h3>
            <p className="text-sm text-dark-gray mb-4">
              Your real API keys are encrypted and stored securely. Use proxy keys in your applications instead.
            </p>
            <a href="/dashboard" className="text-sm font-bold text-safety-orange hover:text-onyx transition-colors">
              Go to Dashboard &rarr;
            </a>
          </div>

          {/* Account Info */}
          <div className="border-2 border-onyx rounded-lg p-8">
            <h2 className="text-2xl font-bold mb-6">Account Information</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-bold mb-2">Email</p>
                <p className="text-dark-gray font-mono">{user?.email}</p>
              </div>
              <div>
                <p className="text-sm font-bold mb-2">Account Created</p>
                <p className="text-dark-gray font-mono">
                  {user?.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : "N/A"}
                </p>
              </div>
            </div>
          </div>

          {/* Change Password */}
          <form onSubmit={handlePasswordUpdate} className="border-2 border-onyx rounded-lg p-8">
            <h2 className="text-2xl font-bold mb-6">Change Password</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold mb-2">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full"
                />
              </div>

              {message && (
                <div
                  className={`p-4 rounded-lg text-sm font-mono ${
                    message.includes("Error")
                      ? "bg-red-100/30 text-red-700 border-l-2 border-red-500"
                      : "bg-safety-orange/10 text-safety-orange border-l-2 border-safety-orange"
                  }`}
                >
                  {message}
                </div>
              )}

              <button type="submit" className="btn-primary w-full">
                Update Password
              </button>
            </div>
          </form>

          {/* Danger Zone */}
          <div className="border-2 border-red-500 rounded-lg p-8 bg-red-50/10">
            <h2 className="text-2xl font-bold mb-2 text-red-600">Danger Zone</h2>
            <p className="text-dark-gray mb-6 text-sm">These actions cannot be undone</p>
            <button
              onClick={handleLogout}
              className="w-full px-8 py-3 bg-red-600/20 text-red-600 rounded-full font-bold text-sm tracking-wide border-2 border-red-600 hover:bg-red-600/30 transition-all"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
