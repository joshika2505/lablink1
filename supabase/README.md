# Supabase Database (`supabase/`)

This directory contains the PostgreSQL schema and optional seed script for running LabLink in production on Supabase.

For full step-by-step setup instructions (creating a project, copying keys, granting your first admin, and configuring Vercel), see [`../DATABASE_SETUP.md`](../DATABASE_SETUP.md).

## Files

| File | Purpose |
| :--- | :--- |
| **`schema.sql`** | Creates all 11 application tables under the `public` schema, relationships, and Row Level Security (RLS) policies. |
| **`seed.sql`** | Optional sample dataset populating initial departments, laboratories, and campus equipment. |

## Tables Defined in `schema.sql`

1. `public.profiles` — User profiles, roles (`student`, `faculty`, `admin`), department, weekly quota/usage, certifications, and faculty approval status.
2. `public.authorized_admins` — Allowlist of email addresses authorized to hold the `admin` role. Checked server-side on every Supabase token verification.
3. `public.departments` — Academic departments, department codes, heads, and uptime metrics.
4. `public.laboratories` — Physical lab rooms, buildings, capacity, occupancy, managers, and map coordinates.
5. `public.equipment` — Shared instrument catalog with specifications, safety guidelines, certification requirements, hourly rates, and status.
6. `public.projects` — Student/faculty research projects with deadlines, grant codes, and AI-recommended equipment IDs.
7. `public.access_requests` — Requests for approval-gated equipment linked to projects.
8. `public.bookings` — Equipment reservations, status transitions (`confirmed`, `pending`, `rejected`, `cancelled`, `alternative_suggested`), and reviewer decisions.
9. `public.conflict_resolutions` — Persisted FairSlot arbitration cases, candidate score breakdowns, alternatives, and resolution metadata.
10. `public.maintenance_logs` — Scheduled, active, and cleared maintenance tasks tied to instruments.
11. `public.notifications` — Per-user in-app notifications (`confirmed`, `warning`, `ai`, `info`).

## Verifying Schema Readiness

After applying `schema.sql` in the Supabase SQL Editor, hit `GET /api/health` on your running app. A healthy deployment returns:

```json
{
  "ok": true,
  "supabaseConfigured": true,
  "supabaseSchemaReady": true,
  "missingTables": [],
  "geminiConfigured": true
}
```
