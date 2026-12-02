// Firebase Cloud Functions deployment script
// Deploy with: firebase deploy --only functions

// functions/src/index.ts
import * as functions from "firebase-functions"
import * as admin from "firebase-admin"

admin.initializeApp()
const db = admin.firestore()

export const callModel = functions.https.onRequest(async (request, response) => {
  response.set("Access-Control-Allow-Origin", "*")
  response.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS, POST, PUT")
  response.set("Access-Control-Allow-Headers", "Content-Type, Authorization")

  if (request.method === "OPTIONS") {
    response.status(204).send("")
    return
  }

  try {
    const { platform, model, prompt, inputs } = request.body
    const authHeader = request.headers.authorization
    const token = authHeader?.split("Bearer ")[1]

    if (!token) {
      response.status(401).json({ error: "Unauthorized" })
      return
    }

    const decodedToken = await admin.auth().verifyIdToken(token)
    const userId = decodedToken.uid

    // Fetch user's API key
    const userDoc = await db.collection("users").doc(userId).get()
    const apiKeys = userDoc.data()?.apiKeys || {}
    const keyData = apiKeys[platform]

    if (!keyData) {
      response.status(404).json({ error: "API key not found for platform" })
      return
    }

    // Decrypt API key using server-side secret
    const encryptionKey = process.env.AES_KEY || "default-key"
    const decryptedKey = decryptAES(keyData.encryptedKey, keyData.iv, encryptionKey)

    let result: any

    // Route to appropriate API
    if (platform === "groq") {
      result = await callGroq(decryptedKey, model, prompt)
    } else if (platform === "openrouter") {
      result = await callOpenRouter(decryptedKey, model, prompt)
    } else if (platform === "huggingface") {
      result = await callHuggingFace(decryptedKey, model, prompt, inputs)
    } else if (platform === "subscribe") {
      result = await callSubscribe(decryptedKey, model, prompt, inputs)
    }

    response.json({ success: true, output: result, raw: {} })
  } catch (error: any) {
    response.status(500).json({ error: error.message })
  }
})

// Helper functions for each platform
async function callGroq(apiKey: string, model: string, prompt: string) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1024,
    }),
  })
  const data = await response.json()
  return data.choices[0].message.content
}

async function callOpenRouter(apiKey: string, model: string, prompt: string) {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
    }),
  })
  const data = await response.json()
  return data.choices[0].message.content
}

async function callHuggingFace(apiKey: string, model: string, prompt: string, inputs: any) {
  const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ inputs: inputs || prompt }),
  })
  const data = await response.json()
  return data
}

async function callSubscribe(apiKey: string, model: string, prompt: string, inputs: any) {
  const response = await fetch("https://api.subscribe.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "x-subscribe-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      ...inputs,
    }),
  })
  const data = await response.json()
  return data.choices[0].message.content
}

function decryptAES(encrypted: string, iv: string, key: string): string {
  // AES-256 decryption logic using Node crypto
  // This is a placeholder - implement with node-jose or similar
  return encrypted // Placeholder
}
