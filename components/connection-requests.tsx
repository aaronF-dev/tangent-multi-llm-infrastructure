"use client"

import { useState, useEffect } from "react"
import {
  getConnectionRequests,
  listenForConnectionRequests,
  acceptConnection,
  rejectConnection,
} from "@/lib/connection-requests"
import { Check, X } from "lucide-react"

export function ConnectionRequestsPanel({ userId }: { userId: string }) {
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState("")
  const [processingId, setProcessingId] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)

    // Initial load
    getConnectionRequests(userId).then((reqs) => {
      setRequests(reqs)
      setLoading(false)
    })

    // Set up real-time listener
    const unsubscribe = listenForConnectionRequests(userId, (newRequests) => {
      setRequests(newRequests)
    })

    return () => unsubscribe()
  }, [userId])

  const handleAccept = async (proxyKey: string) => {
    setProcessingId(proxyKey)
    try {
      await acceptConnection(proxyKey)
      setMessage("Connection accepted!")
      const updated = await getConnectionRequests(userId)
      setRequests(updated)
      setTimeout(() => setMessage(""), 3000)
    } catch (error: any) {
      setMessage(`Error: ${error.message}`)
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async (proxyKey: string) => {
    setProcessingId(proxyKey)
    try {
      await rejectConnection(proxyKey)
      setMessage("Connection rejected")
      const updated = await getConnectionRequests(userId)
      setRequests(updated)
      setTimeout(() => setMessage(""), 3000)
    } catch (error: any) {
      setMessage(`Error: ${error.message}`)
    } finally {
      setProcessingId(null)
    }
  }

  const pendingRequests = requests.filter((r) => r.status === "pending")

  return (
    <div className="space-y-6">
      <h3 className="text-2xl font-bold">Incoming Connection Requests</h3>

      {message && (
        <div className="p-4 bg-safety-orange/10 border-l-4 border-safety-orange text-onyx rounded text-sm">
          {message}
        </div>
      )}

      {loading ? (
        <p className="text-dark-gray">Loading connection requests...</p>
      ) : pendingRequests.length === 0 ? (
        <div className="space-y-4">
          <p className="text-dark-gray">
            {requests.length === 0 ? "No connection requests yet" : "All requests have been processed"}
          </p>

          <div className="border-2 border-onyx rounded-lg p-6 bg-light-gray/30 space-y-4">
            <h4 className="font-bold">Using Your Proxy Key</h4>
            <p className="text-sm text-dark-gray">
              Share your proxy key with Tangent App to enable secure API access without exposing your real credentials.
            </p>
            <div className="bg-gallery-white border border-light-gray rounded p-4 space-y-2">
              <p className="text-xs font-bold">Configuration:</p>
              <p className="text-xs font-mono">1. Copy your tpkg_ proxy key from "Your Proxy Keys" tab</p>
              <p className="text-xs font-mono">2. Paste it in Tangent App settings</p>
              <p className="text-xs font-mono">3. All API calls route through your secured key</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {pendingRequests.map((req) => (
            <div
              key={req.id}
              className="border-2 border-onyx rounded-lg p-6 bg-light-gray/50 hover:border-safety-orange transition-colors"
            >
              <div className="grid grid-cols-3 gap-4 items-center mb-4">
                <div>
                  <p className="text-xs text-dark-gray mb-1">Requester</p>
                  <p className="font-bold">{req.requester}</p>
                </div>

                <div>
                  <p className="text-xs text-dark-gray mb-1">Timestamp</p>
                  <p className="text-sm">{req.timestamp ? new Date(req.timestamp).toLocaleString() : "N/A"}</p>
                </div>

                <div>
                  <p className="text-xs text-dark-gray mb-1">Status</p>
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-light-gray text-onyx">
                    {req.status}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-gallery-white rounded mb-4 border border-light-gray">
                <p className="text-xs text-dark-gray mb-1">Proxy Key</p>
                <p className="font-mono text-xs break-all">{req.id}</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleAccept(req.id)}
                  disabled={processingId === req.id}
                  className="flex-1 px-4 py-2 bg-safety-orange text-gallery-white rounded-lg hover:bg-onyx transition-all text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Check size={14} />
                  Accept
                </button>

                <button
                  onClick={() => handleReject(req.id)}
                  disabled={processingId === req.id}
                  className="flex-1 px-4 py-2 border-2 border-onyx rounded-lg hover:border-red-500 hover:text-red-500 transition-all text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <X size={14} />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {requests.length > pendingRequests.length && (
        <div className="border-t-2 border-light-gray pt-6 mt-6">
          <p className="text-xs text-dark-gray mb-3">Recent Decisions</p>
          <div className="space-y-2">
            {requests
              .filter((r) => r.status !== "pending")
              .slice(0, 3)
              .map((req) => (
                <div key={req.id} className="text-xs p-3 bg-light-gray/50 rounded flex justify-between">
                  <span className="font-mono">{req.id.slice(0, 20)}...</span>
                  <span className={req.status === "accepted" ? "text-safety-orange" : "text-dark-gray"}>
                    {req.status}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
