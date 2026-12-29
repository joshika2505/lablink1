# LabLink

> **AI-powered campus laboratory resource-sharing platform** built with React 19, Express, TypeScript, Supabase (with automatic local JSON fallback), and Google Gemini — featuring a tactile **Claymorphism + Motion** design system and **FairSlot** deterministic conflict arbitration.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-AI-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [FairSlot Conflict Arbitration Engine](#fairslot-conflict-arbitration-engine)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference Summary](#api-reference-summary)
- [Security & Access Control](#security--access-control)
- [Deployment & Guides](#deployment--guides)
- [Codebase Observations & Future Enhancements](#codebase-observations--future-enhancements)

---

## Overview

**LabLink** streamlines how university students, faculty, and administrators discover, reserve, govern, and analyze shared laboratory equipment across campus departments.

Instead of first-come-first-served booking bottlenecks, LabLink pairs a **deterministic FairSlot scoring engine** with **role-scoped Gemini AI assistance (`LabBot`)** so scarce tools (3D printers, oscilloscopes, CNC mills, robotics kits, GPU workstations, etc.) are allocated fairly while faculty retain final approval authority.

The backend operates in **dual-persistence mode**:
- **Production (Supabase / PostgreSQL):** Full multi-table relational persistence with Supabase Auth and Row Level Security (`supabase/schema.sql`).
- **Local Development Fallback:** Automatically runs against a local transactional JSON store (`.data/lablink-db.json`) when Supabase environment variables are unset — no external setup required to boot locally.

---

## Key Features

### For Students & Researchers
- **Equipment Discovery & Smart Match (`/api/ai/discover`):** Browse 6 equipment categories (`Electronics & Circuits`, `3D Printing & Making`, `Robotics`, `Computers & Software`, `Testing & Measurement`, `Mechanical Workshop`) or search in plain English via Gemini.
- **Equipment Detail & Live Booking:** Inspect specifications, safety guidelines, calibration dates, certification requirements, and real-time busy slots before reserving.
- **Conflict-Free Reservations & FairSlot Submission:** When a requested window overlaps an existing booking, students can submit the clash directly to **FairSlot** for structured arbitration and verified open alternatives.
- **Project Workspace & AI Matching (`/api/ai/project-match`):** Track project deadlines and grant codes; Gemini recommends up to 3 compatible tools, safety prerequisites, and estimated weekly hours.
- **Access Requests:** Submit formal requests for approval-gated instruments tied to a project.
- **Interactive Lab Map:** View campus buildings, rooms, live occupancy, and laboratory status.
- **LabBot AI Assistant (`/api/ai/assistant`):** Role-scoped conversational helper grounded in the live equipment catalog, lab list, and the signed-in user's bookings and projects.

### For Faculty & Administrators
- **Approvals Queue:** Approve, reject, or propose alternative time slots/tools for both bookings and project access requests.
- **FairSlot Arbitration Console:** Review side-by-side candidate breakdowns, AI-narrated explanations, verified alternative windows, and accept or override recommendations.
- **Admin Console:**
  - CRUD management for equipment, departments, and laboratories.
  - Instrument status & maintenance scheduling/logging.
  - User role management, faculty access request approvals, and authorized admin allowlist (`authorized_admins`).
  - **Real Utilization Analytics:** Computed deterministically from live bookings and equipment capacity — weekly demand bars, peak hours histogram, category split, high/low demand tools, uptime %, and actionable recommendations.
- **Dedicated Admin Entry Points:** Separate `/admin-login` and `/admin` routes with bootstrap claim support when initializing a fresh local environment.

### Design & UX
- **Claymorphism Design System** (`public/assets/aistudio/DESIGN_34c3a715.md`) using warm parchment surfaces (`#fef9ee`) with mint (`#a8e8d5`), sky blue (`#b0e4fd`), blush pink (`#ffcfd9`), and butter yellow (`#f8de91`) accents.
- **Custom Clay SVG Equipment Artwork** (`src/components/clay/ClayEquipmentArtwork.tsx`) covering 19 distinct instrument themes.
- **Interactive Motion System** powered by `motion` (Framer Motion v12): opening splash screen, parallax hero stage, tactile spring transitions, booking confirmation modal, and animated LabBot mascot.

---

## Architecture

```mermaid
flowchart TD
    Client["React 19 + Vite SPA (src/)"] -->|HTTPS / Bearer Token| API["Express API Server (server.ts)"]
    Vercel["Vercel Serverless Adapter (api/index.ts)"] --> API

    API --> MW["Security Middleware (helmet, cors, rate-limit)"]
    MW --> Auth["Auth Layer (server/auth.ts)"]
    MW --> Alloc["FairSlot Engine (server/allocation.ts)"]
    MW --> Analytics["Analytics Engine (server/analytics.ts)"]
    MW --> Gemini["Gemini AI Service (server/gemini.ts)"]

    Auth -->|"Supabase configured"| Supa["Supabase Auth + Postgres (server/supabaseDb.ts)"]
    Auth -->|"Fallback mode"| Local["Local JSON Store (.data/lablink-db.json via server/db.ts)"]

    Gemini --> GAPI["Google GenAI SDK (gemini-4-hydrogen)"]
```

- **Local Development:** `npm run dev` executes `tsx server.ts`, serving both the Express `/api/*` routes and the frontend.
- **Production (Vercel):** `vercel.json` builds the static SPA to `dist/` and rewrites all `/api/*` requests to the cached serverless Express handler in `api/index.ts`.

For module-level deep dives, see:
- [`server/README.md`](./server/README.md) — Backend services, FairSlot scoring, analytics, and dual persistence.
- [`src/README.md`](./src/README.md) — Frontend architecture, views, routing, and Claymorphism motion system.
- [`supabase/README.md`](./supabase/README.md) — Database schema, tables, RLS, and seeding.

---

## FairSlot Conflict Arbitration Engine

When two bookings overlap on the same tool and date, LabLink computes a **deterministic 100-point priority score** in `server/allocation.ts` (never decided by raw request timestamps):

| Factor | Max Points | Basis |
| :--- | :---: | :--- |
| **Project Deadline Urgency** | 28 | Hours remaining until project deadline (`≤24h` → 28 pts down to `>7d` → 7 pts) |
| **Weekly Fairness & Anti-Repeat Balance** | 22 | Remaining weekly hour quota plus penalty for repeated bookings on the same tool |
| **Safety Certification Match** | 18 | Whether the user holds the required tool certification (`18` matched / `5` otherwise) |
| **Duration & Schedule Fit** | 16 | Shorter, efficient blocks (`≤2h` → 16 pts, `≤4h` → 13 pts, `>4h` → 9 pts) |
| **Project & Equipment Fit** | 16 | Whether the tool is recommended for the project and project description completeness |

After ranking candidates (tie-broken by remaining weekly quota), the engine searches for up to **3 conflict-free alternatives** (same-day nearest hours, compatible peer tool at the exact requested time, or next 3 days). Gemini (`evaluateFairSlotWithAI`) then generates a plain-language explanation **without altering the deterministic winner or inventing slots**.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8.3, Tailwind CSS 4.3, `lucide-react`, `motion` |
| **Backend** | Node.js, Express 4.21, TypeScript (`tsx`), `helmet`, `cors`, `express-rate-limit` |
| **Database & Auth** | Supabase (`@supabase/supabase-js` v2.119) + local JSON fallback (`.data/lablink-db.json`) |
| **AI** | Google GenAI SDK (`@google/genai` v2.4) using `gemini-4-hydrogen` |
| **Deployment** | Vercel (`@vercel/node` serverless function + static SPA) |

---

## Repository Structure

```text
lablink1/
├── api/
│   └── index.ts                  # Vercel serverless adapter wrapping Express app
├── public/assets/aistudio/       # Design tokens (DESIGN_34c3a715.md) & reference screens/HTML
├── server/
│   ├── README.md                 # Backend architecture documentation
│   ├── allocation.ts             # FairSlot deterministic scoring & alternative slot finder
│   ├── analytics.ts              # Live utilization analytics & admin recommendations
│   ├── auth.ts                   # scrypt password hashing, HMAC tokens & Supabase Auth verifier
│   ├── db.ts                     # Local JSON transactional store fallback
│   ├── gemini.ts                 # Server-side Gemini AI integrations (Discover, Project, FairSlot, LabBot)
│   └── supabaseDb.ts             # Production Supabase/PostgreSQL data layer
├── src/
│   ├── README.md                 # Frontend architecture documentation
│   ├── App.tsx                   # Root SPA shell, route guards, state & bootstrap loader
│   ├── index.css                 # Tailwind CSS v4 & theme styles
│   ├── main.tsx                  # React DOM entry point
│   ├── components/
│   │   ├── chat/LabBotChatbot.tsx
│   │   ├── clay/ClayEquipmentArtwork.tsx
│   │   ├── layout/WorkspaceShell.tsx
│   │   ├── motion/               # Splash screen, parallax hero, mascot, confirmation modal
│   │   └── views/                # 10 route views (Landing, Dashboard, Discover, FairSlot, Admin, etc.)
│   ├── lib/
│   │   ├── api.ts                # Typed API client with in-memory Bearer token
│   │   └── supabase.ts           # Browser Supabase client
│   └── types/lablink.ts          # Shared TypeScript domain interfaces & categories
├── supabase/
│   ├── README.md                 # Schema & RLS documentation
│   ├── schema.sql                # Complete PostgreSQL schema (11 tables)
│   └── seed.sql                  # Optional sample departments, labs & equipment seed
├── .env.example                  # Environment variable template
├── DATABASE_SETUP.md             # Step-by-step Supabase setup guide
├── VERCEL_DEPLOY.md              # Step-by-step Vercel production deployment guide
├── server.ts                     # Main Express app & REST API route definitions
├── vercel.json                   # Vercel build, function duration & rewrite config
├── vite.config.ts                # Vite configuration & static asset copier
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Scripts & dependencies
```

---

## Getting Started

### Prerequisites
- **Node.js 20+** (or compatible runtime; `bun.lock` is also present if you prefer Bun)
- **Optional:** A [Supabase](https://supabase.com) project (for Postgres persistence & Auth)
- **Optional:** A [Google Gemini API key](https://aistudio.google.com/app/apikey) (for live AI features)

### Installation & Local Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env and add GEMINI_API_KEY, SESSION_SECRET, and optionally Supabase keys.
# If Supabase keys are left blank, LabLink automatically uses the local JSON store.

# 3. Start the development server (Express API + frontend)
npm run dev
```

### Useful Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Runs `server.ts` via `tsx` for local development |
| `npm start` | Starts the Express server via `tsx server.ts` |
| `npm run build` | Builds the frontend SPA into `dist/` with Vite |
| `npm run preview` | Previews the production Vite build locally |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes `dist/` and `server.js` |

---

## Environment Variables

| Variable | Required | Scope | Purpose |
| :--- | :---: | :--- | :--- |
| `GEMINI_API_KEY` | For AI | Server | Enables Gemini discovery, project matching, FairSlot explanations, and LabBot |
| `APP_URL` | Prod | Server | Hosted application URL |
| `FRONTEND_URL` | Optional | Server | Explicit CORS allowed origin in `server.ts` |
| `SESSION_SECRET` | Prod | Server | HMAC-SHA256 signing key for local server-issued session tokens (use 32+ random bytes) |
| `SUPABASE_URL` | Prod | Server | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Prod | Server | Supabase service role key (never expose to browser) |
| `VITE_SUPABASE_URL` | Prod | Client | Public Supabase project URL for browser auth |
| `VITE_SUPABASE_ANON_KEY` | Prod | Client | Public Supabase anon key for browser auth |
| `ADMIN_EMAIL` | Optional | Server | Initial admin email when running without Supabase |
| `ADMIN_INITIAL_PASSWORD` | Optional | Server | Initial admin password when running without Supabase |

---

## API Reference Summary

All endpoints live in [`server.ts`](./server.ts) and are exposed under `/api/*`:

| Group | Method & Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Checks Supabase connection, schema readiness, missing tables, and Gemini status |
| **Bootstrap** | `GET /api/bootstrap` | Optional | Loads role-scoped initial state (departments, labs, equipment, bookings, analytics, etc.) |
| **Auth** | `POST /api/auth/login`, `/register`, `/demo-session` | Public | Standard user authentication and registration |
| **Admin Auth** | `GET /api/auth/admin-status`, `POST /api/auth/admin-login`, `/admin-claim` | Public | Admin portal status, login, and initial claim |
| **Profile** | `GET /api/auth/me`, `PATCH /api/profile` | Auth | Retrieve or update signed-in user profile |
| **Equipment** | `GET /api/equipment`, `POST/PUT/DELETE/PATCH /api/equipment/:id...` | Public read / Admin write | Catalog browsing, CRUD, and status toggles |
| **Projects** | `GET /api/projects`, `POST /api/projects` | Auth | View and create research projects |
| **Access Requests** | `GET/POST /api/access-requests`, `PATCH /api/access-requests/:id` | Auth / Faculty+Admin | Submit and decide gated equipment access |
| **Bookings** | `GET/POST /api/bookings`, `PATCH /api/bookings/:id/cancel` | Auth | List, create (with FairSlot conflict hook), and cancel reservations |
| **Approvals** | `PATCH /api/approvals/:id` | Faculty/Admin | Approve, reject, or suggest alternative slots for bookings |
| **FairSlot** | `GET /api/fairslot/conflicts`, `POST /api/fairslot/conflicts/:id/resolve` | Auth / Faculty+Admin | Inspect and resolve scheduling conflicts |
| **Admin Ops** | `GET/POST/PATCH/DELETE` on `/api/departments`, `/api/laboratories`, `/api/users/:id/role`, `/api/admin/*` | Admin | Campus structure, faculty approvals, and admin allowlist |
| **Maintenance & Alerts** | `GET/POST /api/maintenance`, `GET /api/notifications`, `PATCH /api/notifications/:id/read` | Public/Auth | Maintenance logs and user notifications |
| **Gemini AI** | `POST /api/ai/discover`, `/api/ai/project-match`, `/api/ai/fairslot/:id/analyze`, `/api/ai/assistant` | Mixed | AI smart match, project analysis, conflict narrative, and LabBot chat |

---

## Security & Access Control

- **Password Hashing:** `scrypt` with per-user 16-byte random salt and `crypto.timingSafeEqual` verification (`server/auth.ts`).
- **Session Tokens:** HMAC-SHA256 signed 7-day tokens with timing-safe signature validation. When using Supabase Auth, user roles are always resolved authoritatively from `public.profiles` and `public.authorized_admins` — client metadata is never trusted for privilege escalation.
- **HTTP Hardening:** `helmet`, configurable `cors`, `1mb` JSON payload limit, and global rate limiting (`100` requests / `15 min` per IP via `express-rate-limit`).
- **Role Hierarchy:** `student` → `faculty` → `admin` enforced both server-side (`requireAuth`, `requireRole`, `requireAuthorizedAdmin`) and in the frontend route guard (`PROTECTED_ROUTES` in `src/App.tsx`).

---

## Deployment & Guides

- **Supabase Database Setup:** See [`DATABASE_SETUP.md`](./DATABASE_SETUP.md) for creating the project, running `supabase/schema.sql`, seeding sample data, and assigning your first admin.
- **Vercel Deployment:** See [`VERCEL_DEPLOY.md`](./VERCEL_DEPLOY.md) for production environment variables, Supabase Auth redirect URLs, health checks, and troubleshooting.

---

## Codebase Observations & Future Enhancements

Based on an analysis of the repository:
- **Package Name:** `package.json` still uses the scaffolded `"name": "react-example"` and `"version": "0.0.0"`; renaming it to `"lablink"` would match `metadata.json`.
- **Rate Limiting & CORS:** `server.ts` reads `process.env.FRONTEND_URL` for CORS, while `.env.example` and `VERCEL_DEPLOY.md` document `APP_URL` — aligning these variable names avoids production CORS mismatches.
- **Session Secret Fallback:** If `SESSION_SECRET` is omitted, `server/auth.ts` generates a random secret per runtime, which invalidates local tokens across server restarts or cold starts. Always set `SESSION_SECRET` in production.
- **Large Monolithic Files:** `server.ts` (~1,600 lines), `server/supabaseDb.ts`, `server/db.ts`, and `src/components/views/ApprovalsAdminView.tsx` are good candidates for splitting into domain-specific route modules and components as the project grows.
- **Testing:** Adding automated unit tests for `server/allocation.ts` (FairSlot scoring & overlap detection) and `server/analytics.ts` would protect core scheduling invariants during refactors.
