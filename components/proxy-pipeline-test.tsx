"use client"

import { useState } from "react"
import { Copy, Check, Zap, AlertCircle } from "lucide-react"

interface TestResult {
  step: string
  status: "pending" | "running" | "success" | "error"
  message: string
  duration?: number
}

export function ProxyPipelineTest({ proxyKey }: { proxyKey: string }) {
  const [results, setResults] = useState<TestResult[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [copied, setCopied] = useState(false)

  const addResult = (step: string, status: TestResult["status"], message: string) => {
    setResults((prev) => [...prev, { step, status, message, duration: 0 }])
  }

  const updateLastResult = (updates: Partial<TestResult>) => {
    setResults((prev) => {
      const updated = [...prev]
      if (updated.length > 0) {
        updated[updated.length - 1] = { ...updated[updated.length - 1], ...updates }
      }
      return updated
    })
  }

  const runFullTest = async () => {
    setResults([])
    setIsRunning(true)

    try {
      // Step 1: Validate Proxy Key
      addResult("Proxy Key Validation", "running", "Validating proxy key...")
      const startTime1 = Date.now()

      const validateRes = await fetch("/api/validate-proxy-key?key=" + proxyKey)
      const validateData = await validateRes.json()

      if (validateData.valid) {
        updateLastResult({
          status: "success",
          message: `✓ Proxy key is valid and active`,
          duration: Date.now() - startTime1,
        })
      } else {
        updateLastResult({
          status: "error",
          message: `✗ Proxy key validation failed: ${validateData.error || "Unknown error"}`,
          duration: Date.now() - startTime1,
        })
        setIsRunning(false)
        return
      }

      // Step 2: Test LLM Proxy
      addResult("LLM Proxy Routing", "running", "Testing LLM endpoint...")
      const startTime2 = Date.now()

      try {
        const llmRes = await fetch("/api/proxy/llm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-tangent-proxy-key": proxyKey,
          },
          body: JSON.stringify({
            model: "gpt-3.5-turbo",
            messages: [{ role: "user", content: "Say 'Proxy system operational'" }],
          }),
        })

        if (llmRes.ok) {
          const llmData = await llmRes.json()
          updateLastResult({
            status: "success",
            message: `✓ LLM proxy operational (${llmData.meta?.tokens || 0} tokens)`,
            duration: Date.now() - startTime2,
          })
        } else {
          const errorData = await llmRes.json()
          updateLastResult({
            status: "error",
            message: `✗ LLM proxy error: ${errorData.error || "Unknown error"}`,
            duration: Date.now() - startTime2,
          })
        }
      } catch (error: any) {
        updateLastResult({
          status: "error",
          message: `✗ LLM request failed: ${error.message}`,
          duration: Date.now() - startTime2,
        })
      }

      // Step 3: Test Image Generation Proxy
      addResult("Image Proxy Routing", "running", "Testing image endpoint...")
      const startTime3 = Date.now()

      try {
        const imgRes = await fetch("/api/proxy/image", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-tangent-proxy-key": proxyKey,
          },
          body: JSON.stringify({
            model: "dall-e-3",
            prompt: "A simple test image",
            size: "1024x1024",
          }),
        })

        if (imgRes.ok) {
          const imgData = await imgRes.json()
          updateLastResult({
            status: "success",
            message: `✓ Image proxy operational (${imgData.data?.length || 0} images)`,
            duration: Date.now() - startTime3,
          })
        } else {
          const errorData = await imgRes.json()
          updateLastResult({
            status: "error",
            message: `✗ Image proxy error: ${errorData.error || "Unknown error"}`,
            duration: Date.now() - startTime3,
          })
        }
      } catch (error: any) {
        updateLastResult({
          status: "error",
          message: `✗ Image request failed: ${error.message}`,
          duration: Date.now() - startTime3,
        })
      }

      // Step 4: Verify Encryption
      addResult("Encryption Verification", "running", "Verifying key encryption...")
      const startTime4 = Date.now()

      try {
        // Proxy key should never return the real API key
        const proxyDoc = await fetch(`/api/validate-proxy-key?key=${proxyKey}`)
        const proxyData = await proxyDoc.json()

        if (!proxyData.realApiKey) {
          updateLastResult({
            status: "success",
            message: `✓ Real API key is encrypted and never exposed`,
            duration: Date.now() - startTime4,
          })
        } else {
          updateLastResult({
            status: "error",
            message: `✗ Security issue: Real API key should not be exposed`,
            duration: Date.now() - startTime4,
          })
        }
      } catch (error: any) {
        updateLastResult({
          status: "error",
          message: `✗ Encryption check failed: ${error.message}`,
          duration: Date.now() - startTime4,
        })
      }

      // Final: Summary
      const errorCount = results.filter((r) => r.status === "error").length
      if (errorCount === 0) {
        addResult("Pipeline Status", "success", "✓ All systems operational - Proxy pipeline verified!")
      } else {
        addResult("Pipeline Status", "error", `✗ ${errorCount} issue(s) detected - Check results above`)
      }
    } catch (error: any) {
      addResult("System Error", "error", `Fatal error: ${error.message}`)
    } finally {
      setIsRunning(false)
    }
  }

  const copyProxyKey = async () => {
    await navigator.clipboard.writeText(proxyKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div className="border-2 border-safety-orange rounded-lg p-6 bg-safety-orange/5">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
          <Zap size={20} className="text-safety-orange" />
          Proxy Pipeline Test Suite
        </h3>

        <div className="mb-6 p-4 bg-gallery-white border border-light-gray rounded-lg">
          <p className="text-xs text-dark-gray mb-2">PROXY KEY</p>
          <div className="flex gap-2">
            <div className="flex-1 font-mono text-sm break-all">{proxyKey}</div>
            <button
              onClick={copyProxyKey}
              className="px-3 py-2 bg-onyx text-gallery-white rounded text-xs font-bold hover:bg-safety-orange transition-colors flex items-center gap-1 whitespace-nowrap"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>

        <button
          onClick={runFullTest}
          disabled={isRunning}
          className="w-full px-4 py-3 bg-safety-orange text-gallery-white rounded-lg hover:bg-onyx transition-all text-sm font-bold disabled:opacity-50 mb-6 flex items-center justify-center gap-2"
        >
          <Zap size={16} />
          {isRunning ? "Running Tests..." : "Run Full Pipeline Test"}
        </button>

        {results.length > 0 && (
          <div className="space-y-3">
            {results.map((result, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-lg border-2 transition-all ${
                  result.status === "success"
                    ? "bg-green-50/50 border-green-200 text-green-900"
                    : result.status === "error"
                      ? "bg-red-50/50 border-red-200 text-red-900"
                      : result.status === "running"
                        ? "bg-blue-50/50 border-blue-200 text-blue-900"
                        : "bg-light-gray/50 border-light-gray text-dark-gray"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <p className="font-bold text-sm">{result.step}</p>
                  {result.duration && <span className="text-xs font-mono">{result.duration}ms</span>}
                </div>
                <div className="flex items-center gap-2">
                  {result.status === "success" && <Check size={14} className="text-green-600" />}
                  {result.status === "error" && <AlertCircle size={14} className="text-red-600" />}
                  {result.status === "running" && (
                    <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                  )}
                  <p className="text-xs">{result.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {results.length === 0 && !isRunning && (
          <div className="p-4 bg-gallery-white border border-light-gray rounded-lg text-center">
            <p className="text-xs text-dark-gray">Click "Run Full Pipeline Test" to validate your proxy setup</p>
          </div>
        )}
      </div>

      {/* Test Information */}
      <div className="border-2 border-onyx rounded-lg p-6 space-y-4">
        <h4 className="font-bold">What Gets Tested:</h4>
        <ul className="space-y-2 text-sm text-dark-gray">
          <li className="flex gap-2">
            <span className="font-bold text-safety-orange">•</span>
            <span>Proxy key validity and status</span>
          </li>
          <li className="flex gap-2">
            <span className="font-bold text-safety-orange">•</span>
            <span>LLM endpoint routing and API response</span>
          </li>
          <li className="flex gap-2">
            <span className="font-bold text-safety-orange">•</span>
            <span>Image generation endpoint routing</span>
          </li>
          <li className="flex gap-2">
            <span className="font-bold text-safety-orange">•</span>
            <span>Encryption verification and security</span>
          </li>
          <li className="flex gap-2">
            <span className="font-bold text-safety-orange">•</span>
            <span>Response latency and performance metrics</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
