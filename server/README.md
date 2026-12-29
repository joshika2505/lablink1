# Backend Architecture (`server/`)

This directory contains all core server-side business logic, authentication helpers, persistence adapters, analytics computation, and Gemini AI orchestration used by [`../server.ts`](../server.ts) (and wrapped for Vercel serverless deployment by [`../api/index.ts`](../api/index.ts)).

## Module Breakdown

| File | Responsibility |
| :--- | :--- |
| **`auth.ts`** | Authentication & authorization primitives: `scrypt` password hashing with `timingSafeEqual`, HMAC-SHA256 signed local session tokens (7-day expiry), Supabase Admin client initialization, `resolveAuthFromRequest`, `requireAuth`, and `requireRole`. Authoritative roles are always verified against `profiles` and `authorized_admins` when using Supabase. |
| **`allocation.ts`** | **FairSlot** deterministic conflict arbitration engine. Contains `hasOverlap`, `computeHoursUntilDeadline`, `scoreCandidateDeterministically` (100-point rubric across deadline, fairness, safety cert, schedule fit, and project fit), `findRealAlternativeSlots` (returns up to 3 verified open windows), `buildEquipmentTimelineBlocks`, and `buildDeterministicConflictCase`. |
| **`analytics.ts`** | Deterministic utilization analytics (`computeRealUtilizationAnalytics`) derived from live `equipment`, `bookings`, and `maintenance` records: uptime %, nominal 40h/week per-tool utilization, weekday demand bars, peak hours histogram, category split, high/low demand tools, and actionable admin recommendations. |
| **`db.ts`** | Local transactional JSON fallback store backed by `.data/lablink-db.json`. Automatically active when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are not configured, enabling zero-setup local development. |
| **`supabaseDb.ts`** | Production Supabase/PostgreSQL data adapter implementing schema readiness checks (`checkSchemaStatus`), domain queries/mutations, conflict errors (`DbConflictError`), forbidden errors (`DbForbiddenError`), and schema errors (`DbSchemaError`). |
| **`gemini.ts`** | Server-side wrapper around `@google/genai` using `gemini-4-hydrogen` with structured JSON schemas (`responseMimeType: 'application/json'`) and `ThinkingLevel.LOW`. Implements: `discoverEquipmentWithAI`, `analyzeProjectWithAI`, `evaluateFairSlotWithAI`, and `askLabAssistantWithAI`. |

## Dual-Persistence Flow

1. Every route in `server.ts` checks `isSupabaseServerConfigured()` (from `auth.ts`).
2. When configured, requests route to `supabaseDb` (PostgreSQL).
3. When unconfigured, requests route transparently to `db` (`.data/lablink-db.json`).
4. `GET /api/health` reports the active mode and lists any missing Supabase tables.

## FairSlot AI Guardrails

In `gemini.ts`, `evaluateFairSlotWithAI` **never** decides the winner or invents alternative time slots. The deterministic engine in `allocation.ts` selects both the primary candidate and verified alternatives first; Gemini only produces a student-friendly narrative explanation constrained by schema validation and ID allowlists.
