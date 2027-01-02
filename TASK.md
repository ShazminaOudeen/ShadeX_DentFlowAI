# DentFlow AI — Round 4 Build Checklist (Team ShadeX)

- **Competition:** SparkX '26 — Round 4 (Working Prototype)
- **Submission Deadline:** **3 Jan 2027, 23:59** (Tag: `submission-4`)
- **Grand Finale:** **9 Jan 2027, E401 UCSC**
- **Budget:** LKR 0 / USD 0 (100% Free Tier)
- **Target KPI:** ≤ 90 seconds Voice-Stop → Quote Approved

---

## 0. Initial Repo & Design System Setup (Lead — Done Once)

- [x] `backend/` folder structure (`main.py`, `requirements.txt`, `.env.example`, `app/{api/v1,core,services}`)
- [x] Python `.venv` created and FastAPI dependencies verified (`/health` + `/docs`)
- [x] `frontend/` Next.js 14 (TypeScript + Tailwind CSS + App Router) scaffolded
- [x] Shared packages installed (`lucide-react`, `recharts`, `html2canvas`, `jspdf`)
- [x] Frontend route folders (`/queue`, `/chart/[id]`, `/quote/[id]`, `/handout/[id]`, `/follow-up`)
- [x] Root `.gitignore`, `.env.example`, and `frontend/.env.local.example`
- [x] Shared data contract (`frontend/src/lib/types.ts`)
- [x] Clinical design system (`tailwind.config.ts`, `globals.css`, EN/SI/TA fonts in `layout.tsx`, `StatusBadge.tsx`, `AppShell.tsx`)
- [x] `README.md` updated with folder structure, setup steps, and branch workflow
- [x] Run `npx tsc --noEmit && npm run lint && npm run build` inside `frontend/`
- [x] Commit & push initial setup to `main`

---

## 1. Team Tracks & Branches (Claim Before Coding)

Create your branch from `main` — never push unfinished work directly to `main`.

| Track | Modules | Feature Branch | Owner |
|---|---|---|---|
| **Track A: Backend & AI** | M1 + M2 | `feat/track-a-backend` | _Claim here_ |
| **Track B: Frontend Core** | M3 (Screens 0–2C) | `feat/track-b-core-ui` | _Claim here_ |
| **Track C: Quotes & PDF** | M4 + M5 (Screens 3–4) | `feat/track-c-quotes-pdf` | _Claim here_ |
| **Track D: QA, Copy & Tracker** | M6 (Screen 5 + i18n + QA) | `feat/track-d-followup-qa` | _Claim here_ |

---

## 2. Day-1 Free-Tier Account Setup (Do Once)

- [x] **Vercel (Frontend):** Connect `ShadeX_DentFlowAI`, Root Directory `frontend` (`https://dentflow-ai-sigma.vercel.app`, LKR 0)
- [x] **Vercel (Backend):** Connect `ShadeX_DentFlowAI`, Root Directory `backend` — replaces Render/Railway so LKR 0 & no card (`https://dentflow-ai-api.vercel.app`)
- [x] **Supabase:** Created free project (`dentflow-ai`), ran `schema.sql`, seeded all 6 tables, RLS ON (LKR 0)
- [x] **Google AI Studio:** Generated free `GEMINI_API_KEY` (LKR 0)
- [x] **Groq Cloud:** Generated free `GROQ_API_KEY` (LKR 0)

---

## 3. Module Checklists (M1–M6)

### M1 — Backend Core, DB Schema & Seed Data | Owner: `Shazmina`
- [x] **M1.1** FastAPI project with CORS (`localhost:3000` + `*.vercel.app`) & `/docs` Swagger UI
- [x] **M1.2** Create Supabase PostgreSQL tables: `patients`, `consultations`, `tooth_findings`, `fee_schedule`, `quotes`, `follow_ups`
- [x] **M1.3** Write Sri Lankan seed data (8 demo patients incl. *Kasun Perera* — Penicillin allergy, `si`, Tooth 16 RCT + CBU + Zirconia Crown, Tooth 37 Scaling, LKR 53,000; 16 LKR procedures)
- [x] **M1.4** CRUD endpoints: `GET/POST /api/v1/queue`, `GET /api/v1/queue/{id}`, `PATCH /api/v1/queue/{id}/status`, `GET/PUT /api/v1/fees`
- [x] **M1.5** Automatic in-memory fallback store if `SUPABASE_URL`/`SUPABASE_KEY` are empty
- [x] **M1.6** Deploy backend publicly on Vercel Free Tier (`https://dentflow-ai-api.vercel.app`) & verify `/health` and `/docs`

### M2 — Voice-to-FDI Charting & Dental NLP Engine | Owner: `Shazmina`
- [x] **M2.1** `POST /api/v1/voice/parse` accepting raw transcript JSON OR uploaded audio clip (`multipart/form-data`)
- [x] **M2.2** Strict JSON Gemini Flash prompt extracting `[{tooth_fdi, surface, condition, procedure_code, fee_lkr, visit_stage, confidence}]` (validates valid FDI `11–48`)
- [x] **M2.3** Handle Sri Lankan spoken phrasing (`"upper right 6"` → `16`, `"lower left 7"` → `37`, `"UR6"`, `"RCT"`, `"scaling"`, `"distal caries"`)
- [x] **M2.4** Deterministic regex/keyword fallback parser (fires if key missing, >8s timeout, or invalid JSON)
- [x] **M2.5** Return `low_confidence: true` when any confidence `< 0.75` or tooth cannot be mapped
- [x] **M2.6** Bundle 3 preloaded sample transcripts (`sample_clips.json` + `GET /api/v1/voice/samples`: RCT + Crown, Scaling & Filling, Low-Confidence Ambiguous Input)

### M3 — Launch, Queue & Interactive 32-Tooth FDI Chart (Screens 0–2C) | Owner: `Shazmina`
- [x] **M3.1** Screen 0 (`/`): Passwordless chair selector (`Chair 01 / 02`), Dentist vs. Receptionist toggle, `"Enter Clinic Workspace"` & `"Jump to Voice Demo"` CTAs
- [x] **M3.2** Screen 1A–1D (`/queue`): Status tabs (`All`, `In Chair`, `Waiting`, `Completed`), EN/SI/TA badges, search bar & allergy pill (`Allergy: Penicillin`)
- [x] **M3.3** `+ Quick Walk-In` modal calling `POST /api/v1/queue`
- [x] **M3.4** Interactive 32-Tooth FDI Odontogram (`Odontogram32.tsx`): Upper `18–11 | 21–28`, Lower `48–41 | 31–38`, `≥44px` touch targets, color + text code (`CAR`, `RCT`, `CRN`, `SCL`)
- [x] **M3.5** Browser Web Speech API mic capture (Ready → Listening → Mapped) + `"Play Sample Voice Note"` button
- [x] **M3.6** Yellow Low-Confidence Recovery Banner (`Re-speak` / `Tap Tooth to Fix Manually`) + live LKR total strip & timer start

### M4 — Itemized LKR Quote & Visit Staging Engine (Screen 3) | Owner: `Aathika`
- [x] **M4.1** Screen 3 (`/quote/[id]`): Read-only 32-tooth verification strip + itemized procedure table
- [x] **M4.2** Interactive Tooth Popover (e.g., Tooth 16 → RCT LKR 18,000 + Zirconia Crown LKR 24,000 = LKR 42,000)
- [x] **M4.3** Editable LKR fee inputs, clinic discount/adjustment field, Visit Stage dropdown (`Visit 1 / 2 / 3`)
- [x] **M4.4** Pay-Per-Visit Installment Split toggle showing exact Visit 1 / Visit 2 / Visit 3 LKR subtotals
- [x] **M4.5** Reversible row delete with 5-second **Undo** toast + `+ Add Procedure` modal from clinic fee schedule
- [x] **M4.6** `Approve & Generate Patient Pass` calling `POST /api/v1/quotes` (`is_locked: true`), stops `≤90s` timer, navigates to `/handout/[id]`

### M5 — Bilingual Patient Handout, A4 PDF & WhatsApp Share (Screen 4) | Owner: `Sahnas Thufail`
- [x] **M5.1** Screen 4 (`/handout/[id]`): Strict **Read-Only** Patient View (zero edit, delete, or `+ Add Procedure` icons)
- [x] **M5.2** Trilingual switcher pill: `English | Sinhala + English | Tamil + English` via `src/lib/i18n.ts`
- [x] **M5.3** Plain-language labels beside clinical codes (`RCT — Root Canal Therapy`) + Visit 1/2/3 LKR roadmap & aftercare checklist
- [x] **M5.4** A4 PDF export (`window.print()` with `@media print` or `html2canvas` after `document.fonts.ready`) + confirmation modal — verify **no `□□□` Sinhala/Tamil boxes**
- [x] **M5.5** Mobile WhatsApp Preview Overlay + real click-to-WhatsApp share (`https://wa.me/{phone}?text=...`)
- [x] **M5.6** Visible **PDPA Privacy & Consent Checkbox** required before enabling WhatsApp share

### M6 — Follow-Up Tracker, Trilingual Copy, KPI Timer & Deployment (Screen 5) | Owner: `Sheni Kularatne`
- [x] **M6.1** Screen 5 (`/follow-up`): Dynamic KPI cards (`Active Multi-Visit Plans`, `Avg. Time Saved`, `Multi-Visit LKR Pipeline`)
- [x] **M6.2** Filterable retention table (`All`, `Advised`, `Scheduled`, `Completed`), search bar & 1-click status dropdown (`PATCH /api/v1/follow-ups/{id}`)
- [x] **M6.3** Trilingual WhatsApp Reminder Modal (`EN / SI+EN / TA+EN` via `wa.me`, marks `last_reminded_at`)
- [ ] **M6.4** Natively verify natural Sinhala & Tamil translations for all 15+ dental procedures & aftercare checklists *(drafts added; flagged `needs human review`)*
- [x] **M6.5** Wire global `≤90s` Chairside Timer pill from Voice Start (Screen 2) → Quote Approved (Screen 3)
- [x] **M6.6** Deploy `frontend/` to Vercel with `NEXT_PUBLIC_API_URL` pointing to `dentflow-ai-api.vercel.app`; confirm live deployments respond *(run final Incognito mobile + desktop walkthrough before tagging `submission-4`)*

---

## 4. Quick Integration Checklist (Before Tagging `submission-4`)

- [x] **M1 ↔ M3:** New walk-in on `/queue` immediately appears in status tabs and opens in `/chart/[id]`
- [x] **M2 ↔ M3:** `"Play Sample Voice Note"` highlights FDI teeth (and triggers yellow banner on ambiguous sample)
- [x] **M3 ↔ M4:** Proceeding to `/quote/[id]` carries all mapped/edited findings and computes accurate Visit 1/2/3 totals
- [x] **M4 ↔ M5:** Approving a quote locks it, stops the `≤90s` timer, and renders read-only EN/SI/TA handout + crisp PDF + `wa.me` link
- [x] **M5 ↔ M6:** Approved multi-visit plan appears on `/follow-up` as `Advised` with working reminder modal
- [x] **Extra Clinic Features:** `/fees` live clinic fee schedule editor (`PUT /api/v1/fees`) and `/patients/[id]` visit history with historical `?quote=` handouts & Compare Visits

---

## 5. SparkX '26 Judge-Proof Checklist

- [x] **1. Zero-Mic Judge Demo:** 9 bundled `.ogg` sample voice notes (EN/SI/TA × 3 scenarios) + synced transcript on Screen 2
- [x] **2. Live ≤90s KPI Timer:** Global per-patient timer badge (excludes idle `>300s` runs from Follow-Up average)
- [x] **3. Offline / Error Resilience:** Regex fallback + in-memory seed store + 3D WebGL ErrorBoundary
- [x] **4. Read-Only Safety & Undo:** Edit/delete + Undo on Screen 3; locked Read-Only Pass on Screen 4; Dentist/Receptionist role toggle
- [x] **5. Privacy Consent Step:** Visible PDPA notice & WhatsApp opt-in checkbox on Screen 4
- [x] **6. One-Command & Local Setup:** `docker-compose.yml` + `frontend/Dockerfile` + zero-key local commands *(verified locally via `docker compose up`: backend healthy on `:8000`, frontend live on `:3000`)*
- [ ] **7. Clean ≤3-Minute Video:** Record walkthrough and paste public link into `docs/submission-4/demo-video.txt`
- [x] **8. Updated GitHub Docs:** Live Vercel URLs, Functional vs. Simulated table, AI disclosure, `LIMITATIONS.md` *(push `submission-4` tag after video & fresh-clone test)*
