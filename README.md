# DentFlow AI: Chairside Voice-to-Charting & Visual Treatment Copilot

[![Figma Prototype](https://img.shields.io/badge/Prototype-Figma-F24E1E?logo=figma&logoColor=white)](https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=46-4&p=f&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=46%3A4&show-proto-sidebar=1)
![SparkX 2026](https://img.shields.io/badge/SparkX-2026-6D28D9)
![Team](https://img.shields.io/badge/Team-ShadeX-0F172A)
![University](https://img.shields.io/badge/SLIIT-Undergraduate-1D4ED8)
![Stage](https://img.shields.io/badge/Stage-Submission%204%20Working%20Prototype-2E7D6B)
![Live](https://img.shields.io/badge/Live-Vercel%20HTTPS-000000?logo=vercel&logoColor=white)
![Domain](https://img.shields.io/badge/Domain-Dental%20HealthTech-0F766E)
![Market](https://img.shields.io/badge/Market-Sri%20Lanka%20(LKR)-8D153A)
![Languages](https://img.shields.io/badge/Patient%20Handouts-Sinhala%20%7C%20Tamil%20%7C%20English-4285F4)
![Voice](https://img.shields.io/badge/Voice-Web%20Speech%20%2F%20Whisper-412991?logo=openai&logoColor=white)
![Database](https://img.shields.io/badge/Database-PostgreSQL-336791?logo=postgresql&logoColor=white)
![WhatsApp](https://img.shields.io/badge/Sharing-WhatsApp%20%2B%20PDF-25D366?logo=whatsapp&logoColor=white)
![Hardware](https://img.shields.io/badge/Hardware-Zero%20Extra-success)

**Team ShadeX | SLIIT | SparkX '26**

Hands-free voice charting, transparent LKR visit-split quotes, and bilingual WhatsApp treatment passes for independent Sri Lankan dental clinics.

---

## Project Links

| Resource | Link | Purpose |
|---|---|---|
| Clickable Prototype (Submission 2) | [Open in Figma](https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=46-4&p=f&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=46%3A4&show-proto-sidebar=1) | Full 6-screen interactive consultation flow |
| Round 2 Walkthrough Video & User Testing | [Google Drive](https://drive.google.com/drive/folders/1sNSnv9qjF-ngpaIoeic6OhosHC4-I9iV) | Backup demo video and testing evidence |
| Round 3 Evidence (Surveys & Pilot LOIs) | [Google Drive](https://drive.google.com/drive/folders/1Z3Cs2e0ih-spbj47JrXDtHq6zwknKUdJ?usp=sharing) | Exported survey responses and Round 3 data |
| Round 1 Evidence (Baseline Research) | [Google Drive](https://drive.google.com/drive/folders/1AXoBrVvfqnMrne0326Ag5mNX4gMSNxXk) | Baseline surveys and interviews |
| **Working Prototype — Live Web App (Submission 4)** | [dentflow-ai-sigma.vercel.app](https://dentflow-ai-sigma.vercel.app) | Hosted Next.js 14 frontend (Vercel Free Tier, HTTPS) |
| **Backend API & Swagger Docs (Submission 4)** | [dentflow-ai-api.vercel.app/docs](https://dentflow-ai-api.vercel.app/docs) | Hosted FastAPI backend + `/health` endpoint |
| **Demo Video (≤ 3 min)** | [docs/submission-4/demo-video.txt](docs/submission-4/demo-video.txt) | Public walkthrough video link (update before final tag) |
| **Known Limitations** | [docs/submission-4/LIMITATIONS.md](docs/submission-4/LIMITATIONS.md) | Honest breakdown of mocks, scope limits & edge cases |

---

## Table of Contents

1. [Description](#description)
2. [The Problem](#the-problem)
3. [Who We Built This For](#who-we-built-this-for)
4. [Validation Evidence](#validation-evidence)
5. [How It Works](#how-it-works)
6. [Current Status: Functional vs. Simulated (Transparency Statement)](#current-status-functional-vs-simulated-transparency-statement)
7. [Prototype Screens](#prototype-screens)
8. [AI Components & Tech Stack](#ai-components--tech-stack)
9. [Current Alternatives & Our Difference](#current-alternatives--our-difference)
10. [Go-To-Market & Success Measures](#go-to-market--success-measures)
11. [Costs, Pricing & Sustainability](#costs-pricing--sustainability)
12. [Risks & Mitigations](#risks--mitigations)
13. [Demo Walkthrough (Prototype)](#demo-walkthrough-prototype)
14. [Competition Submissions](#competition-submissions)
15. [Repository Structure](#repository-structure)
16. [Run Locally (Zero API Keys Required)](#run-locally-zero-api-keys-required)
17. [Known Limitations](#known-limitations)
18. [Team & Credits](#team--credits)
19. [References](#references)

---

## Description

DentFlow AI is a browser-based, hands-free clinical copilot built for independent private dental clinics in Sri Lanka (1-4 chairs). A dentist speaks their findings aloud, for example *"Upper right 6 deep distal caries, advise root canal and zirconia crown; lower left 7 mild calculus, schedule scaling."* DentFlow AI then:

1. Maps the findings onto a **32-tooth FDI odontogram** (teeth 11-48).
2. Builds an **itemized LKR quote** split across Visit 1 / 2 / 3 using the clinic's own fee schedule.
3. Generates a **bilingual visual handout** (Sinhala + English, Tamil + English, or English) that the patient keeps on WhatsApp or PDF.
4. Tracks multi-visit plans (**Advised → Scheduled → Completed**) so patients come back for Visit 2 and 3.

**Target users:** independent private dental surgeons and clinic owners (1-4 chairs), especially evening practitioners in urban and suburban Sri Lanka. Their dental assistants and receptionists are daily co-users, and private dental patients aged 18-65 needing multi-visit care are the end beneficiaries.

---

## The Problem

Most dental software assumes a large hospital or an insurance-backed Western clinic with a full desk team. In Sri Lankan independent clinics:

- **Charting breaks hygiene or gets delayed.** Touching keyboards or paper with saliva-exposed gloves risks cross-contamination [4], so dentists either interrupt the exam or chart from memory afterwards, creating backlogs and missed details.
- **Patients don't understand multi-visit plans.** Root canal followed by crown is usually explained verbally, so patients forget which tooth needs work, what each visit costs, and why it matters.
- **Follow-ups are lost.** Once pain subsides, patients drop out before the crown or restoration is complete. Paper cards are easily misplaced.

---

## Who We Built This For

| Role | Who They Are | What Matters Most |
|---|---|---|
| Economic Buyer & Primary User | Independent private dental surgeons / clinic owners (1-4 chairs) | Clean exams, less end-of-session charting, fewer lost multi-visit patients |
| Daily Co-User | Dental assistants & receptionists | Ready-to-send bilingual quotes and simple follow-up lists |
| End Beneficiary | Private dental patients, 18-65 | Knowing which tooth, what happens each visit, and what they owe in LKR now vs. later |

### Market Size

| Level | Estimate | Basis |
|---|---|---|
| **TAM** | ~1,900 dental surgeons / ~1,100-1,300 private chairs | SLDA-represented dental surgeons [3]; assumes ~60-70% run or share private chairs |
| **SAM** | ~450-600 clinics | 1-4 chair private clinics in Colombo, Gampaha, Kalutara, Kandy, Kurunegala |
| **SOM (Year 1)** | 10-20 pilot clinics | Starting in Dehiwala, Nugegoda, Malabe, Eheliyagoda with 2 clinics already signed to a free 2-week pilot LOI |

---

## Validation Evidence

Round 1 (baseline, 28 Nov - 1 Dec 2026) and Round 3 (fresh, 16-19 Dec 2026) data are kept strictly separate. All respondents gave explicit consent.

### Round 1 Baseline (17 patients, 2 dentists, 2 interviews)

| Finding | Result |
|---|---|
| Dentists using manual documentation (paper / notebooks / spreadsheets) | 2 of 2 (100%) |
| Verbal-only patients who didn't fully complete treatment | 6 of 8 (75.0%) |
| Patients shown visual diagrams/X-rays who abandoned treatment completely | 0 of 6 (0.0%) |
| Patients who lost their clinic card or forgot which tooth was treated | 10 of 17 (58.8%) |
| Patients rating a visual WhatsApp summary 4-5 / 5 | 12 of 17 (70.6%) |

### Round 3 Fresh Validation

| Metric | Result |
|---|---|
| Patients surveyed (consenting) | **23 / 23** |
| Definite WhatsApp Pass opt-in | **82.6%** (19/23) |
| Would pick a clinic offering it (similar fees) | **91.3%** (21/23) |
| Patients reporting at least one post-visit issue | 95.7% (22/23) |
| Delayed/skipped follow-up due to unclear cost | 47.8% (11/23) |
| Rated visual tooth map + visit-split LKR summary 5/5 | 73.9% (17/23); mean 4.61/5 |
| Dentists signing non-binding pilot LOI | **2 of 3 (66.7%)** |
| Dentist usefulness score | 3, 4, 5 / 5 (mean 4.0) |
| Dentists flagging drop-off after Visit 1 | 3 of 3 (100%) |

**What the Round 3 data changed:**
- Starter pricing lowered from LKR 5,000-6,500 to **LKR 3,500-4,500 / chair / month**, after 2 of 3 dentists chose the lower band.
- Each dentist named a different hesitation (data privacy, price-list setup and training time, voice accuracy with accents and noise). These now drive our mitigations.
- Lower-volume solo clinics showed less urgency, so we target **busier multi-visit practices first**.

> **Honest interpretation:** these are small convenience samples (n = 23 patients, n = 3 dentists) recruited via peer networks and direct outreach. They validate real workflow pain and give us two pilot leads. They are **not** national statistical proof, and stated opt-in is not guaranteed payment.

---

## How It Works

```
┌──────────────────────────────────────────────────────────┐
│ 1. Chairside Voice Capture                               │
│  • Browser mic (Web Speech / Whisper) or sample audio    │
│  • Text-input fallback; gloves stay on                   │
└───────────────────────┬──────────────────────────────────┘
                        ▼
┌──────────────────────────────────────────────────────────┐
│ 2. Dental-Domain NLP Parsing                             │
│  • Extracts FDI tooth number, surface, condition,        │
│    recommended procedure                                 │
│  • Low-confidence banner → re-speak or 1-tap tooth fix   │
└───────────────────────┬──────────────────────────────────┘
                        ▼
┌──────────────────────────────────────────────────────────┐
│ 3. Live 32-Tooth FDI Odontogram                          │
│  • Colour + text-coded findings (CARIES, RCT, CROWN, SCL)│
│  • Dentist must confirm before anything is saved         │
└───────────────────────┬──────────────────────────────────┘
                        ▼
┌──────────────────────────────────────────────────────────┐
│ 4. LKR Quote Engine                                      │
│  • Matches procedures to the clinic's fee schedule       │
│  • Editable fees, Visit 1/2/3 staging, instalment split  │
└───────────────────────┬──────────────────────────────────┘
                        ▼
┌──────────────────────────────────────────────────────────┐
│ 5. Bilingual Patient Pass                                │
│  • Visual tooth map + itemized LKR + aftercare           │
│  • PDF download or click-to-WhatsApp share               │
└───────────────────────┬──────────────────────────────────┘
                        ▼
┌──────────────────────────────────────────────────────────┐
│ 6. Follow-Up & Retention Tracker                         │
│  • Advised → Scheduled → Completed                       │
│  • Trilingual WhatsApp reminders for Visit 2 / 3         │
└──────────────────────────────────────────────────────────┘
```

**Design target:** voice stop to approved quote in **≤ 90 seconds**, versus a 2-10 minute manual charting baseline.

---

## Current Status: Functional vs. Simulated (Transparency Statement)

### Working Prototype (Submission 4) — Functional vs. Simulated

| Component | Status | Details |
|---|---|---|
| Clinic Launch (`/`) & role switcher | **Functional (client-side RBAC)** | Passwordless Chair 01/02 selector + 1-click `Dentist \| Receptionist` pill (`RoleProvider` in `localStorage`) locking Chart/Quote/Fees tabs in Receptionist mode |
| Clinic Queue (`/queue`) | **Functional** | Live status filters (`All`, `In Chair`, `Waiting`, `Completed`), search, allergy pills, status updates (`PATCH /api/v1/queue/{id}/status`), `+ Quick Walk-In` modal (`POST /api/v1/queue`) |
| Voice capture & 9 bundled `.ogg` clips | **Functional** | Browser Web Speech API + text fallback + 9 real recorded `.ogg` sample voice notes (`EN`, `SI`, `TA` × 3 scenarios, ~173 KB) with word-by-word synced transcript & animated waveform |
| Dental NLP → FDI parser (`/api/v1/voice/parse`) | **Functional** | Gemini Flash (`gemini-flash-lite-latest` primary) → Groq LLM → deterministic EN/SI/TA regex fallback; low-confidence banner (`< 0.75`) with re-speak / manual tap recovery |
| Interactive 2D & 3D FDI Odontogram (`/chart/[id]`) | **Functional** | Default 2D 32-tooth FDI chart (`11–48`) + rotatable procedural Three.js `3D Arch` toggle with shared state, WebGL `ErrorBoundary`, and `XX% AI match` confidence pills |
| LKR Quote & Visit Staging (`/quote/[id]`) | **Functional** | Tooth breakdown popover, editable fees, `ADJ. (LKR)` + clinic discount, Visit 1/2/3 split + progress bar, Undo delete toast, `+ Add Procedure`, locks quote & creates follow-up (`POST /api/v1/quotes`) |
| Clinic Fee Schedule (`/fees`) | **Functional** | Dentist-editable table of 16 LKR procedures saved via `PUT /api/v1/fees` (reflected on next quote and parse; locked read-only in Receptionist mode) |
| Patient Visit History (`/patients/[id]`) | **Functional** | Chronological consultation/quote timeline, historical handout links (`?quote=<id>`), and `Compare Visits` diff view showing added, removed, and fee-changed procedures |
| Bilingual Patient Handout & A4 PDF (`/handout/[id]`) | **Functional** | Strict read-only pass, `EN` / `SI+EN` / `TA+EN` switcher (`Noto Sans Sinhala` & `Noto Sans Tamil`), client-side A4 PDF export (`html2canvas` + `jsPDF`), `@media print`, PDPA consent checkbox, `Copy WhatsApp Message`, and real `https://wa.me/{phone}?text=...` sharing |
| Follow-Up Tracker (`/follow-up`) | **Functional** | Dynamic KPI cards (active plans, avg time saved vs. 120s baseline excl. idle `>300s` runs, LKR pipeline), filters, search, status updates (`PATCH /api/v1/follow-ups/{id}`), and trilingual reminder modal (`wa.me`) |
| Database & zero-key resilience | **Functional** | Pooled Supabase PostgreSQL (`eu-west-1`, 6 tables, RLS ON) with short TTL cache (invalidated on writes) and automatic seeded in-memory fallback when env vars are missing |
| Automated 24-hr WhatsApp reminder toggle | **Simulated (UI only)** | Checkbox on `/handout/[id]` previews the planned scheduled reminder; no paid WhatsApp Business API or background cron sender in MVP |
| Handout footer QR box | **Simulated (UI only)** | Visual clinic-card placeholder; not wired to a dynamic short-URL service yet |
| Demo patient data & auth | **Mock / passwordless** | 8 anonymised seed patients (default *Kasun Perera*, `p_001`) and 16 procedures; no login server or real patient PHI |

See [docs/submission-4/LIMITATIONS.md](docs/submission-4/LIMITATIONS.md) for full details and honest edge cases.

### Completed Research & Design Milestones (Submissions 1-3)

| Component | Status | Details |
|---|---|---|
| Problem definition & primary research | ✅ Done | Round 1: 2 dentists, 17 patients, 2 interviews |
| Interactive UI/UX prototype | ✅ Done | 6-screen Figma flow (Screens 0-5), no dead ends |
| Prototype usability testing | ✅ Done | 2 real patients, 6 comprehension tasks, 2 design iterations made |
| Round 3 demand validation | ✅ Done | 23 patients, 3 dentists, 2 pilot LOIs |
| Market sizing, pricing, GTM, KPIs, cost model | ✅ Done | See Submission 3 document |

### Deliberately Out of Scope

| Item | Why |
|---|---|
| Automated AI diagnosis from X-ray / CBCT | Clinical authority stays 100% with the dentist |
| Paid WhatsApp Business API | MVP uses share links and PDFs instead |
| Insurance, pharmacy, or dental ERP integrations | Not needed for the independent-clinic MVP |
| Custom hardware (USB foot pedals, intraoral camera drivers) | Zero-hardware adoption on existing clinic laptops |

---

## Prototype Screens

| Screen | Purpose & Key Interactions |
|---|---|
| **0. Clinic Launch** | Passwordless 1-click chair selector (Perera Dental Care - Nugegoda, Chair 01), Dentist vs. Receptionist role toggle, direct shortcut to the voice demo |
| **1A-1D. Clinic Queue** | Live queue with filters (All / In Chair / Waiting / Completed), language tags (EN/SI, EN/TA), and a **+ Quick Walk-In** registration modal |
| **2A-2C. Voice Odontogram** | Ready → Listening → Mapped states on the 32-tooth FDI chart with live LKR total and a **Low-Confidence Recovery Banner** (re-speak or manual tooth tap) |
| **3. LKR Treatment Quote** | Read-only tooth verification strip, editable fees, visit-stage dropdowns, pay-per-visit instalment split, reversible row deletion (Undo toast), Patient Pass modal |
| **4. Bilingual Patient Report** | Visual tooth report with itemized LKR, "PDF Saved" confirmation, and Mobile WhatsApp preview overlay |
| **5. Follow-Up Tracker** | Retention dashboard (Advised / Scheduled / Completed) with trilingual WhatsApp reminder preview |

### Usability, Accessibility & Context Fit

- **Cues beyond colour:** every status pairs colour with a text/FDI code (CARIES, RCT / CROWN, SCL) and tooth number.
- **Hands-free & touch targets:** voice-first charting, with 44px+ touch targets for manual fallback.
- **Trilingual:** Sinhala + English, Tamil + English, and English handouts and reminders.
- **Safety & recovery:** persistent allergy alert pill (e.g. Penicillin), low-confidence re-speak banner, Undo toast on deleted quote rows.

### Prototype Testing Result (n = 2 patients)

Both patients correctly identified the 3-visit roadmap, total (LKR 52,500) and Visit 1 payment (LKR 22,000), and both preferred the instalment split ON. Friction found and fixed:
1. Added plain-language descriptions beside clinical shorthand (RCT, CAR, SCL) and clarified line-item visit rollups.
2. Added an explicit read-only patient view, separating dentist-editable controls (Screen 3) from the locked patient summary (Screen 4).

---

## AI Components & Tech Stack

**Implemented in the working prototype (Submission 4):**

- **Speech-to-Text:** browser Web Speech API, optional Groq Whisper (`whisper-large-v3-turbo`) for uploaded audio clips, plus 9 bundled `.ogg` sample voice notes (`EN`/`SI`/`TA`) and text-input fallback.
- **Dental-Domain Extraction:** Google AI Studio Gemini Flash (`gemini-flash-lite-latest` primary) → Groq LLM fallback → deterministic EN/SI/TA regex parser, outputting strict validated JSON (FDI tooth `11–48`, surface, condition, procedure, LKR fee, visit stage, confidence). Every finding passes through **mandatory dentist review and confirmation**.
- **Confidence Guardrail:** parses with `confidence < 0.75` or unmapped teeth trigger the yellow recovery banner (`Re-speak` / `Manual Tooth Tap`).
- **Multilingual Patient Summaries:** deterministic trilingual templates (`EN`, `SI+EN`, `TA+EN`) via `i18n.ts` and `followupI18n.ts` with `Noto Sans Sinhala` / `Noto Sans Tamil` web fonts.

**AI is assistive only.** It never diagnoses; the dentist reviews and approves every finding and quote.

**AI-assisted development disclosure:** all primary surveys, dentist outreach, prototype testing, analysis, and strategic decisions were conducted directly by Team ShadeX. AI coding and writing assistants (including Google Gemini and Figma/Stitch layout tools) were used to improve grammar and clarity, generate Mermaid/diagram drafts, assist with Round 4 TypeScript/Next.js/FastAPI implementation (including trilingual UI copy scaffolding, procedural Three.js tooth geometry, client-side PDF export wiring, and documentation formatting), and debug build/API issues. All clinical codes, LKR calculations, test suites, and Round 3 survey figures were reviewed and verified by Team ShadeX.

### Tech Stack (Submission 4 — 100% Free Tier)

| Layer | Technology | Hosting / Notes |
|---|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, Three.js (`@react-three/fiber` + `drei`), `lucide-react` | Vercel Free Tier (`dentflow-ai-sigma.vercel.app`) |
| Backend API | Python 3.12, FastAPI, Pydantic v2, `httpx` (pooled keep-alive + short TTL cache) | Vercel Free Tier (`dentflow-ai-api.vercel.app`) |
| Database | Supabase PostgreSQL (`eu-west-1`, 6 tables, RLS ON) + automatic in-memory fallback | Free tier (`LKR 0`) |
| Voice & NLP | Web Speech API, bundled `.ogg` audio, Gemini Flash, Groq Whisper/LLM, regex fallback | Optional keys; works offline with zero keys |
| Patient Output | `html2canvas` + `jsPDF` A4 PDF, `@media print`, `https://wa.me` links | Client-side, no paid WhatsApp Business API |
| Containers | `docker-compose.yml` + `backend/Dockerfile` + `frontend/Dockerfile` | Optional one-command local review |

---

## Current Alternatives & Our Difference

| Alternative | Where It Breaks Down | DentFlow AI Difference |
|---|---|---|
| **Handwritten paper cards** (2/3 R3 dentists; 52.2% patients) | Breaks glove hygiene; cards get lost (58.8% in R1); highest patient confusion | Hands-free voice capture and a visual tooth map the patient keeps on WhatsApp |
| **Excel / Google Sheets** (1/3 R3 dentists) | No 32-tooth FDI chart; manual typing mid-exam; no bilingual handout or follow-up queue | 1-click FDI mapping, built-in Visit 1/2/3 LKR splits, ready-to-share summaries |
| **Global dental ERPs** (Cliniko, Open Dental, Dentrix) | USD pricing for larger clinics; keyboard-heavy; no Sinhala/Tamil handouts or LKR visit-split focus | Local LKR pricing, trilingual patient communication, LKR 3,500-4,500 starter tier |
| **Verbal-only / doing nothing** (30.4% of R3 patients) | Patients forget the tooth and the reason; 4/7 verbal-only patients delayed follow-up over unclear cost | ≤ 90 seconds end-to-end, with a clear written and visual takeaway |

**Why a clinic would switch:** recovering just 1 dropped root canal + zirconia crown patient per month (about LKR 42,000 in our prototype's fee schedule) covers the entire LKR 3,500-4,500 monthly starter subscription roughly 9-12 times over.

---

## Go-To-Market & Success Measures

### Adoption Channels

| Channel | First Step |
|---|---|
| **Direct evening clinic visits** | 5-minute live laptop demo in Dehiwala, Nugegoda, Malabe, Eheliyagoda during 4:30-8:30 PM sessions |
| **SLDA & university alumni networks** | Share a 90-second walkthrough video and a free 2-week pilot link in dentist WhatsApp groups |
| **Local dental supply representatives** | Referral partnership after the first 2 pilot clinics complete |

### KPIs

| Metric | Target | Timeframe |
|---|---|---|
| Pilot clinic activation | ≥ 5 clinics onboarded (starting with 2 LOIs) | First 30 days post-MVP |
| Chairside time to quote | ≤ 90 seconds, voice stop → approved quote | 2-week pilot |
| Voice-to-FDI accuracy | ≥ 85% match without manual edit | 2-week pilot |
| Multi-visit follow-up return | +20% lift in Visit 2 booking rate vs. clinic baseline | 60-90 days post-pilot |
| Clinic retention | ≥ 60% of pilot clinics active after 30 days | Day 30 post-trial |

---

## Costs, Pricing & Sustainability

**Pricing:** 2-week free pilot, then **LKR 3,500-4,500 / chair / month** (starter). An optional LKR 5,500 / chair / month all-inclusive tier is reserved for clinics wanting automated WhatsApp Business API reminders.

**Indicative pilot operating cost (10 clinics, ~2,500 consultations/month, ~USD 1 ≈ LKR 350):**

| Cost Item | Est. Monthly (LKR) |
|---|---|
| Web hosting & database | 7,000 - 11,500 |
| Speech-to-text & LLM parsing API | 5,800 - 10,500 |
| WhatsApp delivery & PDFs | 0 - 5,250 |
| Maintenance & outreach | 5,700 - 8,750 |
| **Total** | **18,500 - 36,000** |

Break-even: 6-11 paying clinics at LKR 3,500 / chair / month (or 5-8 at LKR 4,500).

**Sustainability:** Team ShadeX will maintain DentFlow AI after SparkX '26 through dedicated roles (backend & speech-to-text, product & clinic onboarding, frontend / FDI chart & QA, clinical workflow testing & trilingual content). Fallback hosting support may come from university innovation grants or dental supply distributor sponsorships.

---

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| **Clinic noise & Sri Lankan accents** cause transcription errors | Low-confidence banner with 1-tap re-speak or manual FDI override; clinician always confirms before saving |
| **Patient data privacy (PDPA)** flagged by dentists and 13.0% of patients | Role-based access, encrypted storage, no patient data on public links, explicit WhatsApp opt-in consent, visible clinic-counter privacy notice |
| **Slow adoption / training fatigue** | Preloaded Sri Lankan fee template (editable in ~5 minutes), 1-page receptionist cheat sheet, start with the 2 LOI clinics |

---

## Demo Walkthrough (Prototype)

Open the [clickable Figma prototype](https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=46-4&p=f&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=46%3A4&show-proto-sidebar=1) and follow this ~3-minute path:

1. **Screen 0:** pick *Perera Dental Care - Nugegoda, Chair 01* and the Dentist role.
2. **Screen 1:** open the queue, try the status filters, and register a walk-in (*Dineth Silva*) via **+ Quick Walk-In**.
3. **Screen 2:** start charting for *Kasun Perera*, press **Play Sample Voice Note**, and watch findings map onto the FDI chart (live total: LKR 53,000). Trigger the low-confidence banner and recover via re-speak or manual tooth tap.
4. **Screen 3:** tap **Tooth 16** to see the LKR 42,000 breakdown, toggle the pay-per-visit instalment split, delete a row and **Undo**, then approve to generate the Patient Pass.
5. **Screen 4:** switch between English / Sinhala + English / Tamil + English, save the PDF, and preview the mobile WhatsApp handout.
6. **Screen 5:** filter the follow-up queue and preview a trilingual WhatsApp reminder.

Direct flow links for each stage are in the [Submission 2 document](docs/submission-2/).

---

## Competition Submissions

| Stage | Description | Release Tag | Status |
|---|---|---|---|
| Submission 1 | Problem & Solution Proposal | `submission_1` | ✅ Submitted |
| Submission 2 | UI/UX Design & Interactive Prototype | `submission-2` | ✅ Submitted (11 Dec 2026) |
| Submission 3 | Audience & Market Validation | `submission-3` | ✅ Submitted (20 Dec 2026) |
| Submission 4 | Working Prototype | `submission-4` | ✅ Ready for release |

---

## Repository Structure

```text
ShadeX_DentFlowAI/
├── README.md
├── TASK.md
├── docker-compose.yml           # One-command local startup (backend :8000 + frontend :3000)
├── .gitignore
├── .env.example                 # Safe template of all env vars (no real keys)
├── backend/                     # Python 3.12 FastAPI (Vercel Free Tier)
│   ├── Dockerfile               # Python 3.12-slim image (Compose overrides port to 8000)
│   ├── main.py                  # Entry point, CORS, /health, all 6 v1 routers
│   ├── requirements.txt
│   ├── .env.example             # Optional SUPABASE_URL/KEY, GROQ_API_KEY, GEMINI_API_KEY
│   ├── tests/                   # Unit & API tests (test_voice_parser.py)
│   └── app/
│       ├── api/v1/              # queue, fees, voice, quotes, followups, patients
│       ├── core/                # config, db (pooled Supabase + TTL cache + memory fallback), schemas, seed
│       └── services/            # voice_parser (Gemini -> Groq -> regex) + sample_clips.json
├── frontend/                    # Next.js 14 + TypeScript + Tailwind (Vercel Free Tier)
│   ├── Dockerfile               # Multi-stage Node 20 Alpine build
│   ├── .env.local.example       # NEXT_PUBLIC_API_URL=http://localhost:8000
│   ├── public/samples/          # 9 bundled .ogg voice notes (EN/SI/TA × 3, ~173 KB)
│   └── src/
│       ├── app/                 # /, /queue, /chart/[id], /quote/[id], /handout/[id], /follow-up, /fees, /patients/[id]
│       ├── components/          # Odontogram32, Odontogram3D, VoiceCapture, QuoteTable, PdfHandout, AppShell
│       └── lib/                 # types.ts, api.ts, i18n.ts, followupI18n.ts, handout.ts, pdf.ts, clinicState.ts
└── docs/
    ├── submission_1/            SparkX26submission_1_TeamShadeX.pdf
    ├── submission-2/            SparkX26_S2_TeamShadeX.pdf
    ├── submission-3/            TeamShadeX_submission3.pdf + evidence/
    └── submission-4/            LIMITATIONS.md + demo-video.txt
```

---

## Run Locally (Zero API Keys Required)

Both options below work **out of the box with no `.env` files and no API keys** — the backend automatically starts with 8 seeded demo patients, 16 LKR procedures, and the deterministic EN/SI/TA regex parser.

### Prerequisites
- **Option 1 (Docker):** Docker Desktop (with Docker Compose v2)
- **Option 2 (Standard Local Run):** **Node.js 20+** and **Python 3.12+**

### Option 1: One-Command Docker (Recommended if Docker is installed)
```bash
git clone https://github.com/ShazminaOudeen/ShadeX_DentFlowAI.git
cd ShadeX_DentFlowAI
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend health: `http://localhost:8000/health` → `{"status":"ok","db_mode":"memory"}`
- Swagger API docs: `http://localhost:8000/docs`
- Stop containers: `docker compose down`

> Optional: export `SUPABASE_URL`, `SUPABASE_KEY`, `GEMINI_API_KEY`, or `GROQ_API_KEY` in your shell before running `docker compose up` to enable cloud persistence and LLM parsing.

### Option 2: Standard Local Run (No Docker Required)

**Terminal 1 — Backend (FastAPI):**
```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate     # Windows Git Bash (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
uvicorn main:app --reload
```
- Health check: `http://localhost:8000/health` → `{"status":"ok","db_mode":"memory"}`
- Swagger docs: `http://localhost:8000/docs`

**Terminal 2 — Frontend (Next.js 14):**
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```
- Open `http://localhost:3000`

### Optional Environment Variables
Copy `backend/.env.example` → `backend/.env` and `frontend/.env.local.example` → `frontend/.env.local`. **Never commit `.env` or `.env.local`.**
- Leaving `SUPABASE_URL` / `SUPABASE_KEY` empty runs the seeded in-memory store.
- Leaving `GEMINI_API_KEY` / `GROQ_API_KEY` empty runs the deterministic EN/SI/TA regex fallback parser.

### Team Branch Workflow
Create a branch for your assigned track — never push unfinished work directly to `main`:
- **Track A (M1 + M2 — Backend & AI):** `feat/track-a-backend`
- **Track B (M3 — Screens 0–2C & FDI Chart):** `feat/track-b-core-ui`
- **Track C (M4 + M5 — Quotes, PDF & WhatsApp):** `feat/track-c-quotes-pdf`
- **Track D (M6 — Follow-Up, i18n, Timer & QA):** `feat/track-d-followup-qa`

*(Release tag for Submission 4: **`submission-4`**.)*

---

## Known Limitations

See the full honest breakdown in [docs/submission-4/LIMITATIONS.md](docs/submission-4/LIMITATIONS.md). Key highlights:

- **Mock/demo records & passwordless role toggle:** 8 anonymised seed patients and a client-side `Dentist | Receptionist` switcher for easy judge evaluation (no login server or real patient PHI).
- **Simulated WhatsApp automation & QR placeholder:** The 24-hr reminder checkbox is UI-only and the footer QR is a placeholder; sharing uses real click-to-WhatsApp (`https://wa.me/...`) links.
- **Browser Web Speech variability:** Sinhala/Tamil live dictation works best in Chrome/Edge; 9 bundled `.ogg` voice notes and typed transcripts provide a deterministic fallback.
- **Draft SI/TA clinician review pending:** Trilingual strings and A4 PDF rendering work, with final native dentist sign-off tracked in `TASK.md` (`M6.4`).
- **Idle timer exclusion:** Consultation runs `> 300s` (left-open tabs) are excluded from the Follow-Up `avg_charting_seconds` KPI.
- **Small validation samples:** Round 3 used convenience samples (23 patients, 3 dentists); stated opt-in is not guaranteed payment.
- **Out of scope:** X-ray/CBCT AI diagnosis, paid WhatsApp Business API, insurance/pharmacy/ERP integrations, and custom hardware.

---

## Team & Credits

| Member | Role |
|---|---|
| G. Shazmina Oudeen | Team Lead |
| Sahnas Thufail | Member |
| Aathika Asmeer | Member |
| Sheni Kularatne | Member |

**University:** Sri Lanka Institute of Information Technology (SLIIT)
**Event:** SparkX '26

Developed by Team ShadeX for SparkX '26.

