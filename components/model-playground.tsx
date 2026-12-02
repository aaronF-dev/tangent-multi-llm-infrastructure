"use client"

import type React from "react"
import { useState } from "react"
import { auth } from "@/lib/firebase"

const PLATFORM_MODELS = {
  groq: ["mixtral-8x7b-32768", "llama-2-70b-chat"],
  openrouter: ["openai/gpt-3.5-turbo", "anthropic/claude-2"],
  huggingface: ["gpt2", "facebook/opt-350m", "stabilityai/stable-diffusion-2"],
  subscribe: ["gpt-3.5-turbo", "gpt-4", "gpt-4-vision"],
}

export function ModelPlayground({ token }: { token?: string }) {
  const [platform, setPlatform] = useState("groq")
  const [model, setModel] = useState("mixtral-8x7b-32768")
  const [prompt, setPrompt] = useState("")
  const [output, setOutput] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleCall = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setOutput("")
    setLoading(true)

    try {
      const idToken = await auth.currentUser?.getIdToken()

      const response = await fetch("/api/call-model", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          platform,
          model,
          prompt,
          inputs: {},
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "API call failed")
        return
      }

      setOutput(typeof data.output === "string" ? data.output : JSON.stringify(data.output, null, 2))
    } catch (err: any) {
      setError(err.message || "Error calling API")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-2 gap-8">
      <div className="space-y-6">
        <form onSubmit={handleCall} className="space-y-6">
          <div>
            <label className="block text-sm font-bold mb-2">Platform</label>
            <select
              value={platform}
              onChange={(e) => {
                setPlatform(e.target.value)
                setModel(PLATFORM_MODELS[e.target.value as keyof typeof PLATFORM_MODELS][0])
              }}
              className="w-full"
            >
              {Object.keys(PLATFORM_MODELS).map((p) => (
                <option key={p} value={p}>
                  {p.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Model</label>
            <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full">
              {PLATFORM_MODELS[platform as keyof typeof PLATFORM_MODELS]?.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Enter your prompt here..."
              className="w-full min-h-32 font-mono text-sm"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Calling API..." : "Call Model"}
          </button>
        </form>
      </div>

      <div className="space-y-6">
        <div className="border-2 border-onyx rounded-lg p-6 min-h-96 bg-light-gray/50">
          <h3 className="text-sm font-bold mb-4">Output</h3>
          {error && <div className="text-safety-orange text-sm font-mono">{error}</div>}
          {output && <div className="text-sm font-mono text-dark-gray whitespace-pre-wrap">{output}</div>}
          {!error && !output && <div className="text-dark-gray opacity-50 text-sm">Results will appear here...</div>}
        </div>
      </div>
    </div>
  )
}
