# Deployment Guide - Tangent API Playground

## Pre-Deployment Checklist

- [ ] Firebase project created (https://console.firebase.google.com)
- [ ] Firestore database initialized
- [ ] Service account key generated
- [ ] AES encryption key generated (32+ chars)
- [ ] CORS origins configured
- [ ] All environment variables set
- [ ] Firestore rules deployed
- [ ] Tests passing locally

## Step 1: Firebase Setup

### Create Firebase Project

1. Go to https://console.firebase.google.com
2. Click "Add project"
3. Name: `tangent-api`
4. Enable Google Analytics (optional)
5. Create project

### Enable Firestore

1. In Firebase Console, go to Firestore Database
2. Click "Create database"
3. Start in **Production mode**
4. Choose region (us-central1 recommended)
5. Create

### Generate Service Account Key

1. Go to Project Settings (gear icon)
2. Service Accounts tab
3. Click "Generate new private key"
4. Save JSON file safely
5. Extract values for env vars:
   - `FIREBASE_PROJECT_ID` - field: `project_id`
   - `FIREBASE_CLIENT_EMAIL` - field: `client_email`
   - `FIREBASE_PRIVATE_KEY` - field: `private_key`

### Deploy Firestore Rules

\`\`\`bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Deploy rules (from firestore.rules)
firebase deploy --only firestore:rules
\`\`\`

## Step 2: Vercel Deployment

### Connect Repository

1. Push code to GitHub
2. Go to https://vercel.com
3. Click "New Project"
4. Import GitHub repo
5. Select `tangent-api-playground`

### Add Environment Variables

In Vercel Project Settings > Environment Variables, add:

\`\`\`
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyAC-...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tangent-api.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=tangent-api
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=tangent-api.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=350177839112
NEXT_PUBLIC_FIREBASE_APP_ID=1:350177839112:web:...

FIREBASE_PROJECT_ID=tangent-api
FIREBASE_CLIENT_EMAIL=your-service-account@tangent-api.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n

AES_ENCRYPTION_KEY=your_generated_random_key_32_chars_minimum

CORS_ALLOWED_ORIGINS=https://tangentflow.app,https://your-domain.vercel.app,http://localhost:3000

NEXT_PUBLIC_SITE_URL=https://your-domain.vercel.app
\`\`\`

### Deploy

1. Click "Deploy"
2. Wait for build to complete
3. Visit deployment URL

## Step 3: Post-Deployment Testing

### Test Endpoints

\`\`\`bash
# Test connection flow
curl -X POST https://your-domain.vercel.app/api/connect-request \
  -H "Content-Type: application/json" \
  -d '{"proxyKey": "tpkg_test", "clientAppId": "tangent"}'

# Test status check
curl https://your-domain.vercel.app/api/connection-status?proxyKey=tpkg_test

# Test execution
curl -X POST https://your-domain.vercel.app/api/execute \
  -H "x-tangent-proxy-key: tpkg_test" \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "groq",
    "modelId": "mixtral-8x7b-32768",
    "nodeType": "llm",
    "payload": {"messages": [{"role": "user", "content": "hello"}]}
  }'
\`\`\`

### Monitor Logs

\`\`\`bash
vercel logs https://your-domain.vercel.app
\`\`\`

### Check Firestore

1. Firebase Console > Firestore Database
2. Browse collections
3. Verify `proxyKeys`, `connectionRequests`, `usage_events`, `runs`

## Step 4: Production Optimization

### Enable Firestore Indexes

\`\`\`bash
firebase firestore:indexes
\`\`\`

Create these indexes:

**usage_events**
- Field: userId (Ascending)
- Field: timestamp (Descending)

**runs**
- Field: userId (Ascending)
- Field: createdAt (Descending)

**connectionRequests**
- Field: status (Ascending)
- Field: createdAt (Descending)

### Configure Rate Limiting

For production, add rate limiting middleware:

\`\`\`typescript
// middleware.ts
import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, "1 m"),
})

export async function middleware(request: NextRequest) {
  const ip = request.ip || "unknown"
  const { success } = await ratelimit.limit(ip)
  if (!success) return new Response("Rate limited", { status: 429 })
}

export const config = {
  matcher: ["/api/:path*"],
}
\`\`\`

### Enable HTTPS Only

In Vercel Project Settings:
- Enable "Require HTTPS"
- Enable "Require authentication for preview deployments"

### Monitor Performance

1. Vercel Analytics > Real Experience
2. Watch Web Vitals
3. Monitor Firestore usage in Firebase Console

## Troubleshooting

### Build Fails with "Module not found"

Ensure all dependencies in `package.json` are installed:
\`\`\`bash
npm install
\`\`\`

### Firebase Auth Error

- Verify `FIREBASE_PRIVATE_KEY` has correct newlines (`\n`)
- Check service account email matches
- Ensure service account has Firestore permissions

### CORS Errors

- Add your domain to `CORS_ALLOWED_ORIGINS`
- Redeploy to Vercel
- Clear browser cache

### Encryption/Decryption Errors

- Verify `AES_ENCRYPTION_KEY` is set
- Key must be minimum 32 characters
- Don't change key after deploying (breaks existing encrypted data)

### Firestore Rules Rejection

- Check Firestore rules in Firebase Console
- Verify user is authenticated
- Check collection/document paths match

## Monitoring Checklist

After deployment, monitor:

- [ ] Vercel deployment status
- [ ] Firebase Firestore reads/writes
- [ ] API response times
- [ ] Error rates in Vercel logs
- [ ] Database indexes created
- [ ] Rate limiting working
- [ ] CORS headers correct
- [ ] Encryption working

## Support & Escalation

- **Vercel Issues**: https://vercel.com/support
- **Firebase Issues**: https://firebase.google.com/support
- **Code Issues**: Check `BACKEND_SETUP.md` and test locally first

## Rollback Procedure

If deployment breaks:

1. Go to Vercel Project Settings
2. Deployments > select previous working version
3. Click "Redeploy"
4. Takes ~2-3 minutes

## Next Steps

- [ ] Set up monitoring alerts
- [ ] Configure backup strategy
- [ ] Plan usage scaling
- [ ] Document API for external consumers
- [ ] Set up CI/CD pipeline
