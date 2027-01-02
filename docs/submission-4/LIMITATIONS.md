# Known Limitations & Honest Scope — DentFlow AI (Submission 4)

**Team ShadeX | SLIIT | SparkX '26 Round 4 (Working Prototype)**

This document lists what is genuinely functional, what is simulated or mocked, and the known technical and research limitations of the DentFlow AI Round 4 prototype.

---

## 1. Simulated & Mocked Components

| Area | Current Implementation | Limitation |
|---|---|---|
| **Demo patient records** | 8 anonymised seeded patients (e.g. *Kasun Perera*, `p_001`) and 16 LKR fee-schedule procedures | Mock data only — no real patient PHI is stored in the repository or demo database. |
| **Automated 24-hour WhatsApp reminders** | Toggle checkbox on Screen 4 (`/handout/[id]`) | UI-only preview. There is **no paid WhatsApp Business API** or scheduled cron sender in the MVP; sharing uses real click-to-WhatsApp links (`https://wa.me/{phone}?text=...`) opened manually by clinic staff. |
| **Handout footer QR code** | Static visual placeholder box inside the A4 handout footer | Not wired to a dynamic short-URL hosting service yet. |
| **Authentication & role access** | 1-click `Dentist \| Receptionist` role switcher (`RoleProvider`, persisted in `localStorage`) | Intentionally passwordless for judge usability and demo evaluation. It enforces UI/workflow permissions across tabs, **not** server-side JWT/OAuth identity or multi-tenant clinic isolation. |
| **Clinical notes & X-ray imaging** | Text findings mapped onto 2D/3D FDI tooth charts | No radiograph/CBCT upload or AI image diagnosis. Clinical authority stays 100% with the dentist. |

---

## 2. Voice Recognition & NLP Limitations

- **Browser Web Speech API dependency:** Live microphone dictation depends on the browser's speech engine. Chromium browsers (Chrome, Edge) offer the best support; Sinhala (`si-LK`) and Tamil (`ta-LK`) live recognition can still produce phonetic transcription errors with background clinic noise or mixed Singlish/Tanglish phrasing.
- **Mitigations built in:**
  - 9 bundled real recorded `.ogg` sample voice notes (`EN`, `SI`, `TA` × 3 scenarios, ~173 KB total) allow mic-free, deterministic demoing.
  - Typed transcript fallback works in every browser.
  - Gemini Flash → Groq LLM → deterministic regex fallback ensures zero crashes if cloud keys are missing, slow, or rate-limited.
  - Low-confidence guardrail (`confidence < 0.75` or unmapped tooth) displays a yellow recovery banner (`Re-speak` / `Manual Tooth Tap`).
- **Accuracy not yet field-measured:** The target KPI of **≥ 85% voice-to-FDI accuracy without manual edit** remains unvalidated until the 2-week live clinic pilot.

---

## 3. Data Persistence, Cloud Free Tiers & Performance

- **In-memory fallback resets on restart:** When `SUPABASE_URL` / `SUPABASE_KEY` are omitted (e.g. default local run or `docker compose up`), all walk-ins, fee edits, quotes, and follow-ups live in process memory and reset whenever the backend restarts.
- **Short backend TTL cache:** To cut repeated Supabase round-trips (`eu-west-1`), unfiltered table reads are cached in memory for **5 seconds** (`30 seconds` for `fee_schedule`) and immediately invalidated on writes. On multi-instance serverless deployments, a separate instance could briefly serve data up to 5 seconds old (30s for fee edits).
- **Serverless cold starts & free-tier rate limits:** Vercel Hobby serverless functions and free-tier Gemini/Groq APIs can show brief cold-start or rate-limit latency; the backend falls back cleanly to regex parsing and in-memory seed data if upstream APIs time out or return `429`/`503`.
- **Legacy duplicate snapshot cleanup:** Earlier manual test runs created duplicated finding rows on `p_001`; read endpoints in `quotes.py` and `patients.py` apply non-destructive deduplication by `(tooth_fdi, procedure_code, visit_stage, fee_lkr)` so historical handouts remain readable.

---

## 4. Clinical KPI & Localization Notes

- **Idle timer exclusion on Follow-Up KPI:** The `≤ 90s` Chairside Timer is scoped per patient and resets on new patient load, `Clear Chart`, or quote approval. In `GET /api/v1/follow-ups/summary`, historical consultation runs exceeding **`300` seconds** (left-open browser tabs) are excluded from `avg_charting_seconds` so idle sessions do not distort the active charting average.
- **Sinhala & Tamil copy review pending:** Trilingual UI strings, procedure descriptions, and aftercare checklists are functional and verified for font rendering (`Noto Sans Sinhala` / `Noto Sans Tamil`), including client-side A4 PDF export, **but draft translations still require final sign-off from native-speaking dental clinicians** before live patient use (see `M6.4` in `TASK.md`).
- **3D Dental Arch is procedural:** The rotatable `3D Arch` toggle on `/chart/[id]` uses lightweight procedural Three.js geometry (no external `.glb` scans) for anatomical visualization alongside the default `2D Chart`. It falls back automatically to the 2D chart if WebGL is unavailable.

---

## 5. Research & Market Validation Limits

- **Small convenience samples:** Round 3 validation surveyed **23 consenting patients** and **3 dentists** (2 signing non-binding pilot LOIs) via peer networks and direct outreach. Findings confirm workflow pain and early interest — they are **not** national statistical proof.
- **Stated intent vs. paid adoption:** Survey opt-in and clinic-preference responses do not guarantee confirmed switching or paid retention.

---

## 6. Out of Scope (Deliberate MVP Boundaries)

- Automated AI diagnosis from X-rays or CBCT scans
- Paid WhatsApp Business API delivery & two-way bot replies
- Insurance claims, pharmacy prescribing, or full dental ERP accounting
- Custom clinic hardware (USB foot pedals, intraoral camera drivers)
- Full production security audit, user accounts, and encrypted per-tenant HIPAA/PDPA vaulting (required before onboarding real patient records)
