# Tangent API Playground - Backend Setup Guide

## Overview

This document covers the complete backend implementation including:
- Enterprise-grade API endpoints for model calling
- Proxy key validation and connection management
- Server-side encryption/decryption
- Usage tracking and billing events
- Modular provider adapters

## Architecture

### Core Concepts

1. **Proxy Keys** - Generated tokens (format: `tpkg_<32-chars>`) that main Tangent app uses to call models
2. **Connection Requests** - Flow where main app requests access, Playground user approves
3. **Credentials** - Encrypted user API keys stored per provider
4. **Usage Events** - Logged for every API call (for billing/analytics)
5. **Runs** - Per-execution logs with inputs, outputs, and metadata

### Data Flow

\`\`\`
Main Tangent App
    │
    ├─ POST /api/connect-request with proxyKey
    │  └─> Playground shows connection request
    │
    ├─ Playground user clicks Accept
    │  └─> POST /api/accept-connection (updates status to "connected")
    │
    └─ POST /api/execute with x-tangent-proxy-key header
       ├─> Server validates proxy key (connected status)
       ├─> Fetch user credentials from Firestore
       ├─> Decrypt AES-256 encrypted API key
       ├─> Call provider API (Groq, OpenAI, etc.)
       ├─> Normalize response
       ├─> Log usage_event
       └─> Return normalized result
\`\`\`

## Environment Setup

### Required Variables

\`\`\`env
# Firebase Admin SDK credentials
FIREBASE_PROJECT_ID=tangent-api
FIREBASE_CLIENT_EMAIL=your-service-account@tangent-api.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n

# Encryption secret (min 32 characters, should be cryptographically random)
AES_ENCRYPTION_KEY=your_long_random_secret_key_minimum_32_characters_long

# CORS settings (comma-separated origins)
CORS_ALLOWED_ORIGINS=https://tangentflow.app,https://playground.tangent.app,http://localhost:3000

# Optional: Site URL for provider referrer
NEXT_PUBLIC_SITE_URL=https://playground.tangent.app
\`\`\`

## API Endpoints

### 1. POST /api/connect-request

Main app requests connection via proxy key.

**Request:**
\`\`\`bash
curl -X POST http://localhost:3000/api/connect-request \
  -H "Content-Type: application/json" \
  -d '{
    "proxyKey": "tpkg_abc123def456...",
    "clientAppId": "tangent"
  }'
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "status": "pending"
}
\`\`\`

**Use Case:** Main Tangent app initiates connection flow

---

### 2. GET /api/connection-status?proxyKey=tpkg_xxx

Poll connection status.

**Request:**
\`\`\`bash
curl http://localhost:3000/api/connection-status?proxyKey=tpkg_abc123def456...
\`\`\`

**Response (Connected):**
\`\`\`json
{
  "connected": true,
  "status": "connected",
  "proxyStatus": "connected"
}
\`\`\`

**Response (Pending):**
\`\`\`json
{
  "connected": false,
  "status": "pending",
  "proxyStatus": "pending"
}
\`\`\`

---

### 3. POST /api/accept-connection

Playground user accepts/rejects connection.

**Request:**
\`\`\`bash
curl -X POST http://localhost:3000/api/accept-connection \
  -H "Authorization: Bearer <firebase_id_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "proxyKey": "tpkg_abc123def456...",
    "action": "accept"
  }'
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "status": "accepted"
}
\`\`\`

---

### 4. POST /api/execute (Universal Model Execution)

**CRITICAL:** This is the main endpoint main Tangent app calls.

**Request Headers:**
\`\`\`
x-tangent-proxy-key: tpkg_abc123def456...
Content-Type: application/json
\`\`\`

**Request Body - LLM Call:**
\`\`\`json
{
  "provider": "groq",
  "modelId": "mixtral-8x7b-32768",
  "nodeType": "llm",
  "payload": {
    "messages": [
      { "role": "user", "content": "Hello, what is 2+2?" }
    ],
    "temperature": 0.7,
    "max_tokens": 2048
  }
}
\`\`\`

**Request Body - Image Generation:**
\`\`\`json
{
  "provider": "subscribe",
  "modelId": "black-forest-labs/flux-schnell",
  "nodeType": "image",
  "payload": {
    "prompt": "A cinematic poster of a space explorer",
    "num_outputs": 1,
    "image_size": "1024x1024"
  }
}
\`\`\`

**Response (Success):**
\`\`\`json
{
  "status": "ok",
  "result": {
    "text": "2+2 equals 4",
    "raw": {
      "choices": [{ "message": { "content": "2+2 equals 4" } }],
      "usage": { "total_tokens": 150 }
    }
  },
  "meta": {
    "tokens": 150,
    "costEstimate": 0.0001
  }
}
\`\`\`

**Response (Image):**
\`\`\`json
{
  "status": "ok",
  "result": {
    "images": [
      "https://api.subscribe.dev/output/image_abc123.png"
    ],
    "raw": { ... }
  },
  "meta": {
    "costEstimate": 0.05
  }
}
\`\`\`

**Response (Error):**
\`\`\`json
{
  "status": "error",
  "error": {
    "code": "missing_credential",
    "message": "No Groq API key configured for this user"
  }
}
\`\`\`

---

### 5. GET /api/job/:jobId

Poll async job status (video/long-running operations).

**Request:**
\`\`\`bash
curl "http://localhost:3000/api/job/video_job_123" \
  -H "x-tangent-proxy-key: tpkg_xxx"
\`\`\`

**Response (Completed):**
\`\`\`json
{
  "jobId": "video_job_123",
  "status": "completed",
  "result": {
    "video": {
      "url": "https://api.subscribe.dev/output/video_abc123.mp4"
    }
  }
}
\`\`\`

---

## Provider Handlers

### Supported Providers

| Provider | LLM | Image | Video | Notes |
|----------|-----|-------|-------|-------|
| Groq | ✓ | ✗ | ✗ | Free, fast |
| OpenRouter | ✓ | ✗ | ✗ | Multi-model |
| OpenAI | ✓ | ✓ | ✗ | DALL-E support |
| Anthropic | ✓ | ✗ | ✗ | Claude models |
| HuggingFace | ✓ | ✗ | ✗ | OSS models |
| Subscribe.dev | ✓ | ✓ | ✓ | Unified API |

### Adding New Provider

1. Create `lib/providers/mynewprovider.ts`:

\`\`\`typescript
import { NormalizedResponse, normalizeResponse } from "@/lib/utils/normalize"

export async function callMyNewProvider(
  apiKey: string,
  modelId: string,
  nodeType: string,
  payload: any,
): Promise<NormalizedResponse> {
  try {
    // Call your provider's API
    const response = await fetch("https://api.mynewprovider.com/...", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ... }),
      signal: AbortSignal.timeout(30000),
    })

    if (!response.ok) throw new Error(response.statusText)
    const raw = await response.json()
    return normalizeResponse("mynewprovider", nodeType, raw)
  } catch (error: any) {
    return {
      status: "error",
      error: { code: "provider_error", message: error.message }
    }
  }
}
\`\`\`

2. Add case in `app/api/execute/route.ts`:

\`\`\`typescript
case "mynewprovider":
  result = await callMyNewProvider(apiKey, modelId, nodeType, payload)
  break
\`\`\`

3. Done! Handler now available to all users.

## Testing

### Local Testing

1. Set up `.env.local` with Firebase credentials
2. Create test proxy key via Dashboard UI
3. Call `/api/connect-request` with test proxy key
4. Accept connection via UI
5. Test `/api/execute` with curl or Postman

### Test Image Flow (Subscribe.dev)

Prerequisites:
- Subscribe.dev API key saved in Playground
- Test image file: `/mnt/data/e6204da4-f5f0-4034-9d8f-9250168de989.png` (or upload to Firebase Storage)

**Step 1:** Generate proxy key in Playground Dashboard

**Step 2:** Request connection:
\`\`\`bash
curl -X POST http://localhost:3000/api/connect-request \
  -H "Content-Type: application/json" \
  -d '{
    "proxyKey": "tpkg_your_test_key_here",
    "clientAppId": "test"
  }'
\`\`\`

**Step 3:** Accept connection (via Playground UI or manually):
\`\`\`bash
curl -X POST http://localhost:3000/api/accept-connection \
  -H "Authorization: Bearer <your_firebase_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "proxyKey": "tpkg_your_test_key_here",
    "action": "accept"
  }'
\`\`\`

**Step 4:** Test image generation:
\`\`\`bash
curl -X POST http://localhost:3000/api/execute \
  -H "x-tangent-proxy-key: tpkg_your_test_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "subscribe",
    "modelId": "black-forest-labs/flux-schnell",
    "nodeType": "image",
    "payload": {
      "prompt": "Enhance and stylize this image into a cinematic poster, high contrast, vivid colors",
      "num_outputs": 1,
      "image_size": "1024x1024"
    }
  }'
\`\`\`

### Postman Collection

Import this collection into Postman:

\`\`\`json
{
  "info": {
    "name": "Tangent API Playground",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Connect Request",
      "request": {
        "method": "POST",
        "header": [{ "key": "Content-Type", "value": "application/json" }],
        "body": {
          "mode": "raw",
          "raw": "{\"proxyKey\": \"tpkg_xxx\", \"clientAppId\": \"tangent\"}"
        },
        "url": { "raw": "http://localhost:3000/api/connect-request", "protocol": "http", "host": ["localhost"], "port": "3000", "path": ["api", "connect-request"] }
      }
    },
    {
      "name": "Check Connection Status",
      "request": {
        "method": "GET",
        "url": { "raw": "http://localhost:3000/api/connection-status?proxyKey=tpkg_xxx", "protocol": "http", "host": ["localhost"], "port": "3000", "path": ["api", "connection-status"], "query": [{ "key": "proxyKey", "value": "tpkg_xxx" }] }
      }
    },
    {
      "name": "Accept Connection",
      "request": {
        "method": "POST",
        "header": [
          { "key": "Authorization", "value": "Bearer {{firebaseToken}}" },
          { "key": "Content-Type", "value": "application/json" }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\"proxyKey\": \"tpkg_xxx\", \"action\": \"accept\"}"
        },
        "url": { "raw": "http://localhost:3000/api/accept-connection", "protocol": "http", "host": ["localhost"], "port": "3000", "path": ["api", "accept-connection"] }
      }
    },
    {
      "name": "Execute - Groq LLM",
      "request": {
        "method": "POST",
        "header": [
          { "key": "x-tangent-proxy-key", "value": "tpkg_xxx" },
          { "key": "Content-Type", "value": "application/json" }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\"provider\": \"groq\", \"modelId\": \"mixtral-8x7b-32768\", \"nodeType\": \"llm\", \"payload\": {\"messages\": [{\"role\": \"user\", \"content\": \"Hello!\"}]}}"
        },
        "url": { "raw": "http://localhost:3000/api/execute", "protocol": "http", "host": ["localhost"], "port": "3000", "path": ["api", "execute"] }
      }
    }
  ]
}
\`\`\`

## Security Best Practices

1. **AES Secret Rotation**: Periodically rotate `AES_ENCRYPTION_KEY`
   - Generate new key
   - Run migration to re-encrypt all credentials
   - Update env var
   - Old credentials stay encrypted until re-saved

2. **Rate Limiting**: Implement in production:
   \`\`\`typescript
   // Add redis-backed rate limiter
   const limiter = rateLimit({
     windowMs: 60 * 1000, // 1 minute
     max: 100 // 100 requests per minute per IP
   })
   app.use('/api/', limiter)
   \`\`\`

3. **CORS Validation**: Always validate origin
4. **Audit Logging**: Log all credential access
5. **Encryption at Rest**: Enable Firestore encryption

## Firestore Indexes

For optimal performance, create these indexes:

\`\`\`
Collection: usage_events
Fields: userId (Asc), timestamp (Desc)

Collection: runs
Fields: userId (Asc), createdAt (Desc)

Collection: connectionRequests
Fields: status (Asc), createdAt (Desc)
\`\`\`

## Monitoring & Debugging

### Check Usage Events
\`\`\`bash
firebase firestore:query "usage_events where userId == 'USER_ID'" --database-id="(default)"
\`\`\`

### View Recent Connections
\`\`\`bash
firebase firestore:query "connectionRequests where status == 'pending'" --database-id="(default)"
\`\`\`

### Monitor Errors
Cloud Function logs:
\`\`\`bash
firebase functions:log
\`\`\`

## FAQ

**Q: Why decryption on server and not client?**
A: If you decrypt on client, the decryption key must be sent to client, defeating security.

**Q: What if provider API fails?**
A: Error is returned to caller with `status: "error"` and error code/message. Retries with exponential backoff happen automatically.

**Q: Can I use multiple credentials per provider?**
A: Yes! Query `users/{uid}/credentials where provider == "groq"` and select which to use.

**Q: How do I disable a proxy key?**
A: Set its status to "revoked". Updates immediate in Firestore.

## Support

For issues, check:
1. Firestore rules - verify read/write permissions
2. Environment variables - ensure `AES_ENCRYPTION_KEY` is set
3. CORS settings - check allowed origins
4. Provider API status - verify API credentials are correct
5. Logs - `firebase functions:log` for Cloud Function errors
