import fetch from "node-fetch"

const BASE_URL = process.env.BASE_URL || "http://localhost:3000"
const TEST_PROXY_KEY = process.env.TEST_PROXY_KEY || "tpkg_test_key_123"
const FIREBASE_TOKEN = process.env.FIREBASE_TOKEN || ""

async function test() {
  console.log("🧪 Testing Tangent API Playground Backend\n")

  // Test 1: Connect Request
  console.log("1️⃣  Testing /api/connect-request...")
  try {
    const res = await fetch(`${BASE_URL}/api/connect-request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proxyKey: TEST_PROXY_KEY, clientAppId: "test" }),
    })
    const data = await res.json()
    console.log(`✓ Status: ${res.status}`, data)
  } catch (error: any) {
    console.error(`✗ Error:`, error.message)
  }

  // Test 2: Connection Status
  console.log("\n2️⃣  Testing /api/connection-status...")
  try {
    const res = await fetch(`${BASE_URL}/api/connection-status?proxyKey=${TEST_PROXY_KEY}`)
    const data = await res.json()
    console.log(`✓ Status: ${res.status}`, data)
  } catch (error: any) {
    console.error(`✗ Error:`, error.message)
  }

  // Test 3: Execute (will fail without valid proxy key, but tests endpoint)
  console.log("\n3️⃣  Testing /api/execute...")
  try {
    const res = await fetch(`${BASE_URL}/api/execute`, {
      method: "POST",
      headers: {
        "x-tangent-proxy-key": TEST_PROXY_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        provider: "groq",
        modelId: "mixtral-8x7b-32768",
        nodeType: "llm",
        payload: { messages: [{ role: "user", content: "test" }] },
      }),
    })
    const data = await res.json()
    console.log(`✓ Status: ${res.status}`, data?.error || data?.status)
  } catch (error: any) {
    console.error(`✗ Error:`, error.message)
  }

  console.log("\n✅ Backend tests completed!")
}

test().catch(console.error)
