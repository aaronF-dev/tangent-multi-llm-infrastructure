"use client"

import { useState, useEffect } from "react"
import { getProxyKeys, revokeProxyKey, createProxyKey } from "@/lib/proxy-keys"
import { Copy, Trash2, Plus, Zap } from "lucide-react"

export function ProxyKeyList({ userId, onSelectForTest }: { userId: string; onSelectForTest?: (key: string) => void }) {
  const [proxyKeys, setProxyKeys] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState("")

  useEffect(() => {
    loadProxyKeys()
  }, [userId])

  const loadProxyKeys = async () => {
    try {
      const keys = await getProxyKeys(userId)
      setProxyKeys(keys)
    } catch (error) {
      console.error("Error loading proxy keys:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateKey = async () => {
    setCreating(true)
    try {
      const newKey = await createProxyKey(userId)
      setMessage("Proxy key generated successfully!")
      await loadProxyKeys()
      setTimeout(() => setMessage(""), 3000)
    } catch (error: any) {
      setMessage(`Error: ${error.message}`)
    } finally {
      setCreating(false)
    }
  }

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key)
    setMessage("Copied to clipboard!")
    setTimeout(() => setMessage(""), 2000)
  }

  const handleRevoke = async (key: string) => {
    try {
      await revokeProxyKey(key)
      setMessage("Proxy key revoked")
      await loadProxyKeys()
      setTimeout(() => setMessage(""), 3000)
    } catch (error: any) {
      setMessage(`Error: ${error.message}`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">Your Proxy Keys</h3>
        <button onClick={handleGenerateKey} disabled={creating} className="btn-primary flex items-center gap-2">
          <Plus size={16} />
          {creating ? "Generating..." : "Generate Key"}
        </button>
      </div>

      {message && (
        <div className="p-4 bg-safety-orange/10 border-l-4 border-safety-orange text-onyx rounded text-sm">
          {message}
        </div>
      )}

      {loading ? (
        <p className="text-dark-gray">Loading proxy keys...</p>
      ) : proxyKeys.length === 0 ? (
        <p className="text-dark-gray">No proxy keys yet. Generate one to get started!</p>
      ) : (
        <div className="space-y-3">
          {proxyKeys.map((key) => (
            <div
              key={key.id}
              className="border-2 border-onyx rounded-lg p-6 bg-light-gray/50 hover:border-safety-orange transition-colors"
            >
              <div className="grid grid-cols-4 gap-4 items-center">
                <div className="col-span-2">
                  <p className="text-xs text-dark-gray mb-1">Proxy Key</p>
                  <p className="font-mono text-sm break-all">{key.id}</p>
                </div>

                <div>
                  <p className="text-xs text-dark-gray mb-1">Status</p>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                      key.status === "connected"
                        ? "bg-safety-orange/10 text-safety-orange"
                        : key.status === "revoked"
                          ? "bg-light-gray text-dark-gray"
                          : "bg-light-gray text-onyx"
                    }`}
                  >
                    {key.status}
                  </span>
                </div>

                <div>
                  <p className="text-xs text-dark-gray mb-1">Created</p>
                  <p className="text-xs">{key.createdAt ? new Date(key.createdAt).toLocaleDateString() : "N/A"}</p>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => handleCopy(key.id)}
                  className="flex-1 px-4 py-2 border-2 border-onyx rounded-lg hover:border-safety-orange hover:text-safety-orange transition-all text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Copy size={14} />
                  Copy
                </button>

                {onSelectForTest && key.status !== "revoked" && (
                  <button
                    onClick={() => onSelectForTest(key.id)}
                    className="flex-1 px-4 py-2 border-2 border-safety-orange rounded-lg hover:bg-safety-orange hover:text-gallery-white transition-all text-sm font-bold flex items-center justify-center gap-2 text-safety-orange"
                  >
                    <Zap size={14} />
                    Test
                  </button>
                )}

                <button
                  onClick={() => handleRevoke(key.id)}
                  disabled={key.status === "revoked"}
                  className="flex-1 px-4 py-2 border-2 border-onyx rounded-lg hover:border-red-500 hover:text-red-500 transition-all text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  Revoke
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
