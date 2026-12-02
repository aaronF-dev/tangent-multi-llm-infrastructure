import { type NextRequest, NextResponse } from "next/server"
import { cert } from "firebase-admin/app"
import { decryptApiKey } from "@/lib/utils/crypt"

let db: any = null
let auth: any = null

async function initializeFirebaseAdmin() {
  if (db && auth) return { db, auth }

  if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
    return null
  }

  try {
    const { getAuth } = await import("firebase-admin/auth")
    const { getFirestore } = await import("firebase-admin/firestore")
    const { initializeApp, getApps } = await import("firebase-admin/app")

    const apps = getApps()
    if (!apps.length) {
      initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
        }),
      })
    }

    db = getFirestore()
    auth = getAuth()
    return { db, auth }
  } catch (error) {
    console.error("Firebase Admin initialization error:", error)
    return null
  }
}

export async function POST(request: NextRequest) {
  try {
    const firebase = await initializeFirebaseAdmin()

    if (!firebase) {
      return NextResponse.json(
        { error: "Firebase Admin not configured. Please set environment variables." },
        { status: 500 },
      )
    }

    const { db, auth } = firebase
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.split("Bearer ")[1]

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decodedToken = await auth.verifyIdToken(token)
    const userId = decodedToken.uid

    const { platform, model, prompt, inputs } = await request.json()

    if (!platform || !model || !prompt) {
      return NextResponse.json({ error: "Missing required fields: platform, model, prompt" }, { status: 400 })
    }

    const userDoc = await db.collection("users").doc(userId).get()
    const apiKeys = userDoc.data()?.apiKeys || {}
    const keyData = apiKeys[platform]

    if (!keyData) {
      return NextResponse.json({ error: `API key not configured for ${platform}` }, { status: 404 })
    }

    const AES_SECRET = process.env.AES_ENCRYPTION_KEY || process.env.AES_ENCRYPTION_KEY || "default-key"
    const decryptedKey = decryptApiKey(keyData.encryptedKey, AES_SECRET, keyData.iv)

    let output: any

    switch (platform) {
      case "groq":
        output = await callGroq(decryptedKey, model, prompt)
        break
      case "openrouter":
        output = await callOpenRouter(decryptedKey, model, prompt)
        break
      case "huggingface":
        output = await callHuggingFace(decryptedKey, model, prompt, inputs)
        break
      case "subscribe":
        output = await callSubscribe(decryptedKey, model, prompt, inputs)
        break
      default:
        return NextResponse.json({ error: `Unknown platform: ${platform}` }, { status: 400 })
    }

    await db.collection("history").add({
      userId,
      platform,
      model,
      timestamp: new Date(),
      success: true,
    })

    return NextResponse.json({
      success: true,
      output,
      platform,
      model,
    })
  } catch (error: any) {
    console.error("API call error:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}

async function callGroq(apiKey: string, model: string, prompt: string) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: model || "mixtral-8x7b-32768",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 2048,
    }),
  })

  if (!response.ok) {
    throw new Error(`Groq API error: ${response.statusText}`)
  }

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
      model: model || "openai/gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
    }),
  })

  if (!response.ok) {
    throw new Error(`OpenRouter API error: ${response.statusText}`)
  }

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
    body: JSON.stringify({
      inputs: inputs || prompt,
      parameters: { max_length: 1024 },
    }),
  })

  if (!response.ok) {
    throw new Error(`HuggingFace API error: ${response.statusText}`)
  }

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
      model: model || "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      ...inputs,
    }),
  })

  if (!response.ok) {
    throw new Error(`Subscribe API error: ${response.statusText}`)
  }

  const data = await response.json()
  return data.choices[0].message.content
}

export async function OPTIONS() {
  return NextResponse.json(
    {},
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS, POST",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    },
  )
}
