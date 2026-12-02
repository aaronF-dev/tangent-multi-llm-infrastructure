# Tangent API Playground

A secure, free platform for managing API keys and calling any LLM, image, or video model through a unified interface.

## Features

- **Secure API Key Storage**: AES-256 encryption with server-side decryption
- **Multi-Platform Support**: Groq, OpenRouter, HuggingFace, Subscribe.dev
- **Universal Model Calling**: Single endpoint for all models
- **Free Forever**: No KMS costs, Firebase-based architecture
- **API Call History**: Track and debug all calls
- **Swiss Kinetic Design**: Hyper-clean, grid-obsessed interface with four-corner navigation

## Architecture

\`\`\`
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Next.js Frontend (Swiss Kinetic Design)                  │
│  ├─ Login/Signup (Firebase Auth)                          │
│  ├─ Dashboard (API Key Management)                        │
│  ├─ Playground (Model Testing)                            │
│  ├─ History (Call Tracking)                               │
│  └─ Settings                                              │
│                                                             │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Next.js API Routes                                        │
│  └─ POST /api/call-model (Universal Model Caller)         │
│     ├─ Firebase Auth verification                         │
│     ├─ Fetch encrypted keys from Firestore               │
│     ├─ AES-256 decryption on server                       │
│     └─ Route to platform-specific API                     │
│                                                             │
└────────────────────┬────────────────────────────────────────┘
                     │
      ┌──────────────┼──────────────┬──────────────┐
      ▼              ▼              ▼              ▼
┌──────────┐   ┌───────────┐  ┌──────────┐  ┌───────────┐
│   Groq   │   │OpenRouter │  │HuggingFace   │Subscribe  │
│   API    │   │   API     │  │  API     │  │  API      │
└──────────┘   └───────────┘  └──────────┘  └───────────┘
\`\`\`

## Setup

### 1. Firebase Configuration

The app uses Firebase for:
- Authentication (Email/Password)
- Firestore (API keys storage)
- Cloud Functions (Server-side decryption & routing)

Config is embedded in code:
\`\`\`
projectId: "tangent-api"
authDomain: "tangent-api.firebaseapp.com"
\`\`\`

### 2. Environment Variables

Add to your `.env.local`:

\`\`\`env
# Firebase Admin SDK (for Cloud Functions)
FIREBASE_PROJECT_ID=tangent-api
FIREBASE_CLIENT_EMAIL=your-email@tangent-api.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY=your_private_key

# Encryption key for AES-256
AES_ENCRYPTION_KEY=your_long_random_secret_key_min_32_chars
\`\`\`

### 3. Firestore Security Rules

Deploy these rules to Firestore:

\`\`\`
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    match /history/{historyId} {
      allow read, write: if request.auth != null;
    }
  }
}
\`\`\`

### 4. Deploy Cloud Functions

Set encryption key:
\`\`\`bash
firebase functions:config:set aes.key="YOUR_LONG_RANDOM_SECRET_KEY"
firebase deploy --only functions
\`\`\`

## API Usage

### Call Model Endpoint

\`\`\`bash
POST /api/call-model
Authorization: Bearer <firebase_id_token>
Content-Type: application/json

{
  "platform": "groq",
  "model": "mixtral-8x7b-32768",
  "prompt": "Hello, how are you?",
  "inputs": {}
}
\`\`\`

Response:
\`\`\`json
{
  "success": true,
  "output": "I'm doing well, thank you for asking!",
  "platform": "groq",
  "model": "mixtral-8x7b-32768"
}
\`\`\`

## Design Language: Swiss Kinetic

- **Grid Foundation**: Subtle 50x50px grid background
- **Four-Corner Navigation**: Logo (TL), Menu (TR), Contact (BL), Copyright (BR)
- **Inverted Mask Cursor**: Dynamic cursor that inverts colors on hover
- **Variable Typography**: Syne font at massive sizes with dynamic scaling
- **Safety Orange Accent**: #ff6b35 for all hover/interactive states
- **Smooth Parallax**: Images move at different speeds for depth
- **Momentum Scrolling**: Page continues to glide after scroll stops

## Tech Stack

- **Frontend**: Next.js 16, React 19, Tailwind CSS v4, Framer Motion
- **Backend**: Firebase (Auth, Firestore, Cloud Functions)
- **Security**: AES-256 encryption, Firebase RLS
- **Design**: Swiss Kinetic, Custom CSS animations
- **Deployment**: Vercel (recommended)

## File Structure

\`\`\`
app/
├─ layout.tsx (Syne fonts, global metadata)
├─ globals.css (Swiss Kinetic design system)
├─ page.tsx (Login page)
├─ dashboard/page.tsx (API key management)
├─ playground/page.tsx (Model testing)
├─ history/page.tsx (Call tracking)
├─ docs/page.tsx (Documentation)
├─ settings/page.tsx (Account settings)
└─ api/
   └─ call-model/route.ts (Universal model caller)

components/
├─ cursor-mask.tsx (Inverted mask cursor)
├─ four-corner-frame.tsx (Corner navigation)
├─ login-form.tsx (Firebase auth)
├─ api-key-manager.tsx (Key storage)
├─ model-playground.tsx (Testing UI)
├─ api-call-history.tsx (History view)
├─ variable-typography.tsx (Dynamic fonts)
├─ parallax-section.tsx (Parallax effects)
├─ smooth-scroll-provider.tsx (Momentum scroll)
└─ feature-showcase.tsx (Features grid)

lib/
└─ encryption.ts (AES-256 utils)

scripts/
└─ deploy-functions.ts (Cloud Functions setup)
\`\`\`

## Deployment

### Vercel

1. Connect GitHub repo
2. Add environment variables in Vercel dashboard
3. Deploy: `vercel deploy`

### Firebase Cloud Functions

1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login: `firebase login`
3. Set config: `firebase functions:config:set aes.key="YOUR_KEY"`
4. Deploy: `firebase deploy --only functions`

## Security Notes

- API keys are encrypted with AES-256 before storage
- Decryption happens on server-side only
- Each request requires Firebase authentication
- Row-level security restricts data access
- No API keys are logged or exposed

## Cost

- **Firebase**: Free tier (5GB storage, 50,000 reads/writes/day)
- **Cloud Functions**: Free tier (2M invocations/month)
- **Vercel**: Free tier deployment
- **Zero costs** for API key management and model calling

## License

MIT - Build freely
