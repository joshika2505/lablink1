# LabLink – Vercel Production Deployment Guide

## Prerequisites

1. **Supabase Project** – Follow `DATABASE_SETUP.md` to create and configure
2. **Gemini API Key** – Get from https://aistudio.google.com/app/apikey
3. **Vercel Account** – Connected to your GitHub repo

---

## Step 1: Get Your Credentials

### Supabase
| Variable | Source |
|----------|--------|
| `SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role (SECRET!) |
| `VITE_SUPABASE_URL` | Same as `SUPABASE_URL` |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon public |

### Gemini AI
| Variable | Source |
|----------|--------|
| `GEMINI_API_KEY` | https://aistudio.google.com/app/apikey |

### Session Secret
```bash
# Generate a secure random string:
openssl rand -hex 32
# Or: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Step 2: Set Vercel Environment Variables

Go to **Vercel Dashboard → Your Project → Settings → Environment Variables**

Add these for **ALL environments** (Production, Preview, Development):

| Variable | Value | Notes |
|----------|-------|-------|
| `SUPABASE_URL` | `https://your-project.supabase.co` | Required |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | **Secret** – never expose in client |
| `VITE_SUPABASE_URL` | `https://your-project.supabase.co` | Required (VITE_ prefix = exposed to browser) |
| `VITE_SUPABASE_ANON_KEY` | `eyJ...` | Public key – safe for browser |
| `SESSION_SECRET` | `your-64-char-hex-string` | **Secret** |
| `GEMINI_API_KEY` | `AIza...` | **Secret** |
| `APP_URL` | `https://lablink1.vercel.app` | Your Vercel domain |

> **Important**: `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `GEMINI_API_KEY` must be marked as **Secret** in Vercel (toggle the lock icon).

---

## Step 3: Configure Supabase Auth Settings

In **Supabase Dashboard → Authentication → Settings**:

1. **Site URL**: `https://lablink1.vercel.app` (your Vercel domain)
2. **Redirect URLs**: Add `https://lablink1.vercel.app/**`
3. **Enable email provider** (or your preferred auth method)

---

## Step 4: Add Admin to Authorized Admins

After schema is applied, run in Supabase SQL Editor:

```sql
INSERT INTO public.authorized_admins (email, name, granted_by)
VALUES ('your-admin-email@domain.com', 'Your Name', 'Initial Setup')
ON CONFLICT (email) DO NOTHING;
```

Then register on the deployed app with that email to get admin access.

---

## Step 5: Deploy

### Option A: Git Push (Recommended)
```bash
git add .
git commit -m "Configure production env vars for Vercel"
git push origin main
```
Vercel auto-deploys on push to main.

### Option B: Manual Deploy
```bash
npx vercel --prod
```

---

## Step 6: Verify Deployment

1. Visit `https://lablink1.vercel.app/api/health`
2. Should return:
```json
{
  "ok": true,
  "supabaseConfigured": true,
  "supabaseSchemaReady": true,
  "missingTables": [],
  "geminiConfigured": true
}
```

3. Test login/register flow
4. Test AI endpoints: `/api/ai/discover`, `/api/ai/assistant`

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `supabaseConfigured: false` | Check `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel |
| `supabaseSchemaReady: false` | Re-run `supabase/schema.sql` in Supabase SQL Editor |
| `geminiConfigured: false` | Verify `GEMINI_API_KEY` is set in Vercel (not `.env.local`) |
| CORS errors | Ensure `APP_URL` matches your Vercel domain exactly |
| Admin login fails | Add email to `authorized_admins` table in Supabase |

---

## Security Checklist

- [ ] `SUPABASE_SERVICE_ROLE_KEY` is Secret in Vercel
- [ ] `SESSION_SECRET` is Secret in Vercel  
- [ ] `GEMINI_API_KEY` is Secret in Vercel
- [ ] `VITE_SUPABASE_ANON_KEY` is NOT secret (public key)
- [ ] Supabase RLS policies are enabled (schema.sql handles this)
- [ ] `authorized_admins` table has your email
- [ ] No `.env` files committed to git (they're in `.gitignore`)