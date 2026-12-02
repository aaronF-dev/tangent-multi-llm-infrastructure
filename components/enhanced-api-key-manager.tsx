"use client"

import type React from "react"
import { useState } from "react"
import { getAuth } from "firebase/auth"
import { initializeApp, getApps } from "firebase/app"
import { getFirestore } from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyAC-LAKxVlBd_GeK19ZEt80xS1yGFwgPss",
  authDomain: "tangent-api.firebaseapp.com",
  projectId: "tangent-api",
  storageBucket: "tangent-api.firebasestorage.app",
  messagingSenderId: "350177839112",
  appId: "1:350177839112:web:825881d18aa5d36018a9bd",
}

const apps = getApps()
const app = apps.length ? apps[0] : initializeApp(firebaseConfig)
const db = getFirestore(app)

const PLATFORMS = [
  { id: "groq", name: "Groq", icon: "⚡", desc: "Fast LLM inference" },
  { id: "openrouter", name: "OpenRouter", icon: "🌐", desc: "Multiple LLM models" },
  { id: "huggingface", name: "HuggingFace", icon: "🤗", desc: "Image & text models" },
  { id: "subscribe", name: "Subscribe.dev", icon: "🔄", desc: "Multi-purpose models" },
  { id: "anthropic", name: "Anthropic", icon: "🧠", desc: "Claude models" },
  { id: "openai", name: "OpenAI", icon: "🤖", desc: "GPT models" },
]

export function EnhancedApiKeyManager() {
  const [selectedPlatform, setSelectedPlatform] = useState("groq")
  const [apiKey, setApiKey] = useState("")
  const [keys, setKeys] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [messageType, setMessageType] = useState<"success" | "error">("success")
  const [showPassword, setShowPassword] = useState(false)

  const saveKey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!apiKey.trim()) {
      setMessage("Please enter an API key")
      setMessageType("error")
      return
    }

    setLoading(true)
    try {
      const auth = getAuth()
      const user = auth.currentUser

      if (!user) {
        setMessage("Please sign in to save API keys")
        setMessageType("error")
        setLoading(false)
        return
      }

      const token = await user.getIdToken()

      const response = await fetch("/api/save-key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          realApiKey: apiKey,
          provider: selectedPlatform,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        console.error("[v0] Save key failed:", {
          status: response.status,
          error: data.error,
          details: data,
        })
        setMessage(`Error: ${data.error || "Failed to save API key"}`)
        setMessageType("error")
        return
      }

      setMessage(`${selectedPlatform} key saved! Proxy key: ${data.proxyKey}`)
      setMessageType("success")
      setApiKey("")

      setKeys({
        ...keys,
        [selectedPlatform]: {
          proxyKey: data.proxyKey,
          provider: selectedPlatform,
          status: "active",
          createdAt: new Date(),
        },
      })

      setTimeout(() => setMessage(""), 3000)
    } catch (error: any) {
      console.error("[v0] Save key error:", error)
      setMessage(`Error: ${error.message || "Failed to save API key"}`)
      setMessageType("error")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-12">
      {/* Platform Grid */}
      <div className="grid grid-cols-2 gap-4">
        {PLATFORMS.map((platform) => (
          <button
            key={platform.id}
            onClick={() => setSelectedPlatform(platform.id)}
            className={`p-6 rounded-lg border-2 transition-all text-left ${
              selectedPlatform === platform.id
                ? "border-safety-orange bg-safety-orange/5"
                : "border-light-gray hover:border-onyx"
            }`}
          >
            <div className="text-2xl mb-2">{platform.icon}</div>
            <h4 className="font-bold text-sm">{platform.name}</h4>
            <p className="text-xs text-dark-gray mt-1">{platform.desc}</p>
            <div className="mt-3 text-xs font-mono">
              {keys[platform.id] ? (
                <span className="text-safety-orange">✓ Configured</span>
              ) : (
                <span className="text-mid-gray">○ Add key</span>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Key Input Form */}
      <form onSubmit={saveKey} className="border-2 border-onyx rounded-lg p-8 bg-light-gray/30">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold mb-2 tracking-wide">
              {selectedPlatform.toUpperCase()} API KEY
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-... or your API key"
                className="w-full pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold hover:text-safety-orange"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {message && (
            <div
              className={`p-3 rounded-lg text-sm font-mono ${
                messageType === "error"
                  ? "bg-red-100/30 text-red-700 border-l-2 border-red-500"
                  : "bg-safety-orange/10 text-safety-orange border-l-2 border-safety-orange"
              }`}
            >
              {message}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Saving..." : "Save API Key"}
          </button>
        </div>
      </form>
    </div>
  )
}
