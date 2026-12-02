"use client"

import { useState } from "react"
import { Copy, Check } from "lucide-react"

interface ApiKeyDisplayProps {
  proxyKey: string
  provider: string
  createdAt: string
  lastUsedAt?: string
}

export function ApiKeyDisplay({ proxyKey, provider, createdAt, lastUsedAt }: ApiKeyDisplayProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(proxyKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-4">
      <div className="bg-gallery-white border-2 border-onyx rounded-lg p-6 font-mono text-sm break-all">
        <span className="text-dark-gray">tpkg_</span>
        <span className="text-safety-orange">{proxyKey.replace("tpkg_", "")}</span>
      </div>

      <button
        onClick={handleCopy}
        className="w-full px-4 py-3 bg-safety-orange text-gallery-white rounded-lg hover:bg-onyx transition-all text-sm font-bold flex items-center justify-center gap-2"
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? "Copied" : "Copy Proxy Key"}
      </button>

      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="bg-light-gray p-3 rounded border border-light-gray">
          <p className="text-dark-gray mb-1">Provider</p>
          <p className="font-bold capitalize">{provider}</p>
        </div>
        <div className="bg-light-gray p-3 rounded border border-light-gray">
          <p className="text-dark-gray mb-1">Created</p>
          <p className="font-bold">{new Date(createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      <div className="bg-gallery-white border border-light-gray rounded-lg p-4 space-y-3">
        <p className="text-xs font-bold">Usage Instructions:</p>
        <div className="text-xs space-y-2 font-mono text-dark-gray">
          <div>
            <p>Add header to requests:</p>
            <p className="text-onyx">x-tangent-proxy-key: {proxyKey}</p>
          </div>
          <div>
            <p>LLM calls:</p>
            <p className="text-onyx">POST /api/proxy/llm</p>
          </div>
          <div>
            <p>Image generation:</p>
            <p className="text-onyx">POST /api/proxy/image</p>
          </div>
        </div>
      </div>
    </div>
  )
}
