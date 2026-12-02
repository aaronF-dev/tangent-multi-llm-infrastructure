"use client"

import type React from "react"

import { useState } from "react"
import { Copy, Check, Eye, EyeOff } from "lucide-react"

const PROVIDERS = [
  { id: "openai", name: "OpenAI", desc: "GPT models & DALL-E" },
  { id: "groq", name: "Groq", desc: "Fast LLM inference" },
  { id: "openrouter", name: "OpenRouter", desc: "Multiple LLM models" },
  { id: "anthropic", name: "Anthropic", desc: "Claude models" },
  { id: "huggingface", name: "HuggingFace", desc: "Image & text models" },
  { id: "subscribe", name: "Subscribe.dev", desc: "Multi-purpose models" },
]

interface ProxyKey {
  proxyKey: string
  provider: string
  status: string
  createdAt: string
  lastUsedAt?: string
}

export function ProxyKeyManager({ userId, onProxyKeyGenerated }: { userId: string; onProxyKeyGenerated?: () => void }) {
  const [selectedProvider, setSelectedProvider] = useState("openai")
  const [apiKey, setApiKey] = useState("")
  const [showApiKey, setShowApiKey] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [generatedProxyKey, setGeneratedProxyKey] = useState<ProxyKey | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)

  const saveApiKey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!apiKey.trim()) {
      setMessage("Please enter your API key")
      return
    }

    setLoading(true)
    try {
      const token = await getAuthToken()
      if (!token) {
        setMessage("Authentication required")
        setLoading(false)
        return
      }

      const response = await fetch("/api/save-key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          realApiKey: apiKey,
          provider: selectedProvider,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to save API key")
      }

      const data = await response.json()

      setGeneratedProxyKey({
        proxyKey: data.proxyKey,
        provider: selectedProvider,
        status: "pending",
        createdAt: new Date().toISOString(),
      })

      setMessage(`Proxy key generated! Your API key is now secured.`)
      setApiKey("")
      onProxyKeyGenerated?.()

      setTimeout(() => setMessage(""), 4000)
    } catch (error: any) {
      setMessage(`Error: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const copyProxyKey = async () => {
    if (generatedProxyKey) {
      await navigator.clipboard.writeText(generatedProxyKey.proxyKey)
      setCopiedKey(true)
      setTimeout(() => setCopiedKey(false), 2000)
    }
  }

  const getAuthToken = async () => {
    try {
      const { initFirebase } = await import("@/lib/firebase")
      const { auth } = await initFirebase()
      const user = auth.currentUser
      if (user) {
        return await user.getIdToken()
      }
    } catch (error) {
      console.error("Auth error:", error)
    }
    return null
  }

  return (
    <div className="space-y-8">
      {/* Provider Selection */}
      <div>
        <h3 className="text-lg font-bold mb-4">Select Your Provider</h3>
        <div className="grid grid-cols-2 gap-3">
          {PROVIDERS.map((provider) => (
            <button
              key={provider.id}
              onClick={() => setSelectedProvider(provider.id)}
              className={`p-4 rounded-lg border-2 text-left transition-all ${
                selectedProvider === provider.id
                  ? "border-safety-orange bg-safety-orange/5"
                  : "border-light-gray hover:border-onyx"
              }`}
            >
              <div className="font-bold text-sm">{provider.name}</div>
              <div className="text-xs text-dark-gray mt-1">{provider.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* API Key Input Form */}
      <form onSubmit={saveApiKey} className="border-2 border-onyx rounded-lg p-8 bg-light-gray/30 space-y-6">
        <div>
          <label className="block text-sm font-bold mb-3 tracking-wide">{selectedProvider.toUpperCase()} API KEY</label>
          <p className="text-xs text-dark-gray mb-3">
            Your real API key will be encrypted and stored securely in Firestore. A proxy key will be generated for you
            to use instead.
          </p>
          <div className="relative">
            <input
              type={showApiKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your API key (e.g., sk-... or sk_...)"
              className="w-full pr-12"
            />
            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold hover:text-safety-orange transition-colors"
            >
              {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {message && (
          <div
            className={`p-3 rounded-lg text-sm font-mono ${
              message.includes("Error")
                ? "bg-red-100/30 text-red-700 border-l-2 border-red-500"
                : "bg-safety-orange/10 text-safety-orange border-l-2 border-safety-orange"
            }`}
          >
            {message}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Saving..." : "Save API Key & Generate Proxy Key"}
        </button>
      </form>

      {/* Generated Proxy Key Display */}
      {generatedProxyKey && (
        <div className="border-2 border-safety-orange rounded-lg p-8 bg-safety-orange/5 space-y-6">
          <div>
            <p className="text-xs font-bold text-dark-gray mb-2 tracking-wide">YOUR PROXY KEY</p>
            <div className="bg-gallery-white border-2 border-onyx rounded-lg p-4 font-mono text-sm break-all">
              {generatedProxyKey.proxyKey}
            </div>
          </div>

          <button
            onClick={copyProxyKey}
            className="w-full px-4 py-3 bg-safety-orange text-gallery-white rounded-lg hover:bg-onyx transition-all text-sm font-bold flex items-center justify-center gap-2"
          >
            {copiedKey ? <Check size={16} /> : <Copy size={16} />}
            {copiedKey ? "Copied to Clipboard" : "Copy Proxy Key"}
          </button>

          <div className="bg-gallery-white border border-light-gray rounded-lg p-4 space-y-3">
            <p className="text-xs font-bold">How to Use:</p>
            <div className="text-xs space-y-2 font-mono">
              <p className="text-dark-gray">
                Add to request header:
                <br />
                <span className="text-onyx">x-tangent-proxy-key: {generatedProxyKey.proxyKey}</span>
              </p>
              <p className="text-dark-gray">
                LLM endpoint:
                <br />
                <span className="text-onyx">POST /api/proxy/llm</span>
              </p>
              <p className="text-dark-gray">
                Image endpoint:
                <br />
                <span className="text-onyx">POST /api/proxy/image</span>
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-safety-orange">
            <p className="text-xs text-dark-gray mb-3">Status Information:</p>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="bg-gallery-white p-3 rounded border border-light-gray">
                <p className="text-dark-gray">Provider</p>
                <p className="font-bold">{generatedProxyKey.provider}</p>
              </div>
              <div className="bg-gallery-white p-3 rounded border border-light-gray">
                <p className="text-dark-gray">Status</p>
                <p className="font-bold capitalize">{generatedProxyKey.status}</p>
              </div>
              <div className="bg-gallery-white p-3 rounded border border-light-gray">
                <p className="text-dark-gray">Created</p>
                <p className="font-bold text-xs">{new Date(generatedProxyKey.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
