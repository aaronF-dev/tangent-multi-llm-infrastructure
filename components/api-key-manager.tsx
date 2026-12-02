"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { doc, setDoc, getDoc } from "firebase/firestore"
import CryptoJS from "crypto-js"
import { db } from "@/lib/firebase"

const PLATFORMS = ["groq", "openrouter", "huggingface", "subscribe"]

export function ApiKeyManager({ userId }: { userId: string }) {
  const [platform, setPlatform] = useState("groq")
  const [apiKey, setApiKey] = useState("")
  const [keys, setKeys] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  useEffect(() => {
    loadKeys()
  }, [userId])

  const loadKeys = async () => {
    try {
      const userDoc = await getDoc(doc(db, "users", userId))
      if (userDoc.exists()) {
        const apiKeys = userDoc.data().apiKeys || {}
        setKeys(Object.keys(apiKeys).reduce((acc, key) => ({ ...acc, [key]: true }), {}))
      }
    } catch (error) {
      console.error("Error loading keys:", error)
    }
  }

  const saveKey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!apiKey) {
      setMessage("Please enter an API key")
      return
    }

    setLoading(true)
    try {
      const encryptionKey = "temp-client-encryption"
      const encrypted = CryptoJS.AES.encrypt(apiKey, encryptionKey).toString()
      const iv = CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(apiKey.slice(0, 16)))

      const userRef = doc(db, "users", userId)
      const userDoc = await getDoc(userRef)
      const existingKeys = userDoc.data()?.apiKeys || {}

      await setDoc(
        userRef,
        {
          apiKeys: {
            ...existingKeys,
            [platform]: {
              encryptedKey: encrypted,
              iv: iv,
            },
          },
        },
        { merge: true },
      )

      setMessage(`${platform} key saved successfully`)
      setApiKey("")
      setKeys({ ...keys, [platform]: true })

      setTimeout(() => setMessage(""), 3000)
    } catch (error: any) {
      setMessage(`Error: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={saveKey} className="border-2 border-onyx rounded-lg p-8 bg-light-gray/50">
        <div className="grid gap-6">
          <div>
            <label className="block text-sm font-bold mb-2">Platform</label>
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-full">
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your API key here"
              className="w-full font-mono"
            />
          </div>

          {message && (
            <div className="p-4 bg-safety-orange/10 border-l-4 border-safety-orange text-onyx rounded text-sm">
              {message}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Saving..." : "Save API Key"}
          </button>
        </div>
      </form>

      <div className="border-2 border-onyx rounded-lg p-8">
        <h3 className="text-2xl font-bold mb-6">Saved Keys Status</h3>
        <div className="grid grid-cols-2 gap-4">
          {PLATFORMS.map((p) => (
            <div
              key={p}
              className={`p-4 rounded-lg border-2 transition-all ${
                keys[p] ? "border-safety-orange bg-safety-orange/5" : "border-light-gray bg-light-gray/50"
              }`}
            >
              <p className="font-bold text-sm">{p.toUpperCase()}</p>
              <p className={`text-xs mt-1 ${keys[p] ? "text-safety-orange" : "text-dark-gray"}`}>
                {keys[p] ? "✓ Configured" : "○ Not configured"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
