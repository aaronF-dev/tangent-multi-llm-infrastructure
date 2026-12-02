"use client"

import { CursorMask } from "@/components/cursor-mask"
import { FourCornerFrame } from "@/components/four-corner-frame"

export default function DocsPage() {
  return (
    <main className="min-h-screen bg-gallery-white">
      <CursorMask />
      <FourCornerFrame />
      <div className="grid-frame" />

      <div className="section">
        <div className="w-full max-w-4xl mx-auto space-y-12">
          <div className="mb-16">
            <h1 className="text-6xl mb-4">Documentation</h1>
            <p className="text-dark-gray text-lg">Setup and integration guide for Tangent API</p>
          </div>

          <div className="space-y-8">
            <section className="border-b-2 border-light-gray pb-8">
              <h2 className="text-3xl font-bold mb-4">Getting Started</h2>
              <p className="text-dark-gray mb-4">
                Tangent API Playground is a secure, free platform for managing API keys and calling any LLM, image, or
                video model.
              </p>
              <div className="bg-light-gray/30 p-6 rounded-lg border-2 border-light-gray font-mono text-sm">
                <div className="space-y-2">
                  <p>1. Sign up with your email</p>
                  <p>2. Add your API keys in Dashboard</p>
                  <p>3. Use the Playground to test models</p>
                  <p>4. Integrate with your app via REST API</p>
                </div>
              </div>
            </section>

            <section className="border-b-2 border-light-gray pb-8">
              <h2 className="text-3xl font-bold mb-4">API Endpoint</h2>
              <div className="bg-light-gray/30 p-6 rounded-lg border-2 border-light-gray font-mono text-sm overflow-x-auto">
                <p className="text-safety-orange">POST /api/call-model</p>
                <p className="mt-4 text-dark-gray">Request body:</p>
                <pre className="mt-2 text-xs">{`{
  "platform": "groq" | "openrouter" | "huggingface" | "subscribe",
  "model": "model-name",
  "prompt": "your prompt here",
  "inputs": {}
}`}</pre>
              </div>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-4">Supported Platforms</h2>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { name: "Groq", models: "Fast LLM inference" },
                  { name: "OpenRouter", models: "Multiple LLM providers" },
                  { name: "HuggingFace", models: "Image & text generation" },
                  { name: "Subscribe.dev", models: "Multi-purpose models" },
                ].map((p) => (
                  <div
                    key={p.name}
                    className="p-4 border-2 border-light-gray rounded-lg hover:border-safety-orange transition-colors"
                  >
                    <p className="font-bold">{p.name}</p>
                    <p className="text-xs text-dark-gray mt-1">{p.models}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}
