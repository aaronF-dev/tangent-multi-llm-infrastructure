"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { CursorMask } from "@/components/cursor-mask"
import { FourCornerFrame } from "@/components/four-corner-frame"
import { ProxyKeyManager } from "@/components/proxy-key-manager"
import { ProxyKeyList } from "@/components/proxy-key-list"
import { ConnectionRequestsPanel } from "@/components/connection-requests"
import { ProxyPipelineTest } from "@/components/proxy-pipeline-test"

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("save-key")
  const [selectedProxyKeyForTest, setSelectedProxyKeyForTest] = useState<string | null>(null)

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
        <div className="w-full max-w-4xl mx-auto">
          <div className="mb-12">
            <h1 className="text-6xl mb-2">Dashboard</h1>
            <p className="text-dark-gray">Secure API key proxy system — Production Mode</p>
          </div>

          <div className="flex gap-4 mb-8 border-b-2 border-light-gray overflow-x-auto">
            <button
              onClick={() => setActiveTab("save-key")}
              className={`px-4 py-3 font-bold text-sm tracking-wide border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "save-key"
                  ? "border-safety-orange text-safety-orange"
                  : "border-transparent text-dark-gray hover:text-onyx"
              }`}
            >
              API Key Manager
            </button>
            <button
              onClick={() => setActiveTab("proxy-keys")}
              className={`px-4 py-3 font-bold text-sm tracking-wide border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "proxy-keys"
                  ? "border-safety-orange text-safety-orange"
                  : "border-transparent text-dark-gray hover:text-onyx"
              }`}
            >
              Your Proxy Keys
            </button>
            <button
              onClick={() => setActiveTab("connections")}
              className={`px-4 py-3 font-bold text-sm tracking-wide border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "connections"
                  ? "border-safety-orange text-safety-orange"
                  : "border-transparent text-dark-gray hover:text-onyx"
              }`}
            >
              Connections
            </button>
            <button
              onClick={() => {
                setActiveTab("test")
                if (!selectedProxyKeyForTest) {
                  // Will prompt user to select a proxy key
                }
              }}
              className={`px-4 py-3 font-bold text-sm tracking-wide border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "test"
                  ? "border-safety-orange text-safety-orange"
                  : "border-transparent text-dark-gray hover:text-onyx"
              }`}
            >
              Test Pipeline
            </button>
          </div>

          <div className="space-y-8 mb-8">
            {activeTab === "save-key" && (
              <div className="animate-fade-in">
                <ProxyKeyManager userId={user?.uid} onProxyKeyGenerated={() => setActiveTab("proxy-keys")} />
              </div>
            )}

            {activeTab === "proxy-keys" && (
              <div className="animate-fade-in">
                <ProxyKeyList
                  userId={user?.uid}
                  onSelectForTest={(key) => {
                    setSelectedProxyKeyForTest(key)
                    setActiveTab("test")
                  }}
                />
              </div>
            )}

            {activeTab === "connections" && (
              <div className="animate-fade-in">
                <ConnectionRequestsPanel userId={user?.uid} />
              </div>
            )}

            {activeTab === "test" && (
              <div className="animate-fade-in">
                {selectedProxyKeyForTest ? (
                  <ProxyPipelineTest proxyKey={selectedProxyKeyForTest} />
                ) : (
                  <div className="border-2 border-onyx rounded-lg p-8 text-center space-y-4 bg-light-gray/30">
                    <p className="text-dark-gray">Please select a proxy key to test from the "Your Proxy Keys" tab</p>
                    <button
                      onClick={() => setActiveTab("proxy-keys")}
                      className="px-6 py-3 bg-safety-orange text-gallery-white rounded-lg hover:bg-onyx transition-all font-bold inline-block"
                    >
                      Go to Proxy Keys
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button onClick={handleLogout} className="btn-secondary mt-8 w-full">
            Sign Out
          </button>
        </div>
      </div>
    </main>
  )
}
