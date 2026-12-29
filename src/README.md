# Frontend Architecture (`src/`)

The LabLink frontend is a **React 19 + TypeScript + Vite 8** single-page application styled with **Tailwind CSS v4**, custom **Claymorphism** tokens, and **Motion (`motion` v12)** animations.

## Entry Points & Core Layers

| File / Folder | Responsibility |
| :--- | :--- |
| **`main.tsx`** | React DOM root mount. |
| **`index.css`** | Tailwind CSS v4 import and custom design tokens/utility classes. |
| **`App.tsx`** | Central application shell: manages URL syncing (`/` , `/admin-login`, `/admin`), route guards (`PROTECTED_ROUTES`), bootstrap data loading, Supabase auth listener, notifications, and active view switching. |
| **`types/lablink.ts`** | Shared TypeScript interfaces for users, departments, labs, equipment, bookings, projects, access requests, FairSlot conflict cases, maintenance logs, notifications, and utilization analytics. |
| **`lib/api.ts`** | Typed `fetch` wrapper for all `/api/*` endpoints. Holds the session Bearer token in memory and attaches normalized error metadata (`status`, `conflictDetected`, `schemaError`, `suggestedAlternative`). |
| **`lib/supabase.ts`** | Initializes the browser Supabase client when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured. |

## Components

### Views (`src/components/views/`)
- `LandingPage.tsx` — Public marketing/overview entry with interactive parallax hero stage.
- `AdminLoginView.tsx` — Dedicated admin authentication and first-time claim screen (`/admin-login`).
- `AuthModal.tsx` — Student/faculty sign-in and registration modal (including faculty access request option).
- `DashboardView.tsx` — Role-aware overview of bookings, quick actions, and lab highlights.
- `DiscoverView.tsx` — Filterable equipment catalog paired with Gemini natural-language Smart Match.
- `EquipmentDetailView.tsx` — Detailed tool specifications, safety guidelines, busy slot calendar, and booking / FairSlot submission form.
- `FairSlotView.tsx` — Interactive FairSlot conflict arbitration view with candidate score breakdowns, timeline blocks, and alternative slot selection.
- `ApprovalsAdminView.tsx` — Unified Faculty Approvals queue & Admin Management console (equipment/dept/lab CRUD, maintenance logs, user roles, faculty requests, authorized admin allowlist, and utilization analytics).
- `ProjectsAndReservationsView.tsx` — Exports `ProjectsView` (AI-assisted project planner & access requests) and `ReservationsView` (booking history, cancellations, and suggested alternatives).
- `LabMapAndSettingsView.tsx` — Exports `LabMapView` (interactive campus lab directory/map) and `SettingsView` (profile preferences and certifications).

### Layout, Chat, Clay & Motion
- `layout/WorkspaceShell.tsx` — Persistent navigation chrome, role badges, and notification center.
- `chat/LabBotChatbot.tsx` — Floating/docked AI assistant powered by `/api/ai/assistant` with suggested equipment chips and route shortcuts.
- `clay/ClayEquipmentArtwork.tsx` — Custom tactile Claymorphism SVG illustrations for all 19 `ClayEquipmentTheme` instrument types.
- `motion/` — `OpeningSplashScreen.tsx`, `ParallaxHeroStage.tsx`, `LabBotMascot.tsx`, `BookingConfirmationModal.tsx`, and `MotionPrimitives.tsx` (shared spring physics such as `SPRING_TACTILE`).
