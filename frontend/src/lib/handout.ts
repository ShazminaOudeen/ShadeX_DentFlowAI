import {
  API_BASE_URL,
  type FeeScheduleItem,
  type LanguageCode,
  type Patient,
  type Quote,
  type ToothFinding,
  type VisitStage,
} from "@/lib/types";
import {
  buildAftercareChecklist,
  getFdiToothDescriptor,
  HANDOUT_UI_STRINGS,
  resolveProcedureLabel,
  translateCondition,
  type ProcedureTranslation,
} from "@/lib/i18n";

// Exact client-side mirror of backend/app/core/seed.py for resilient offline fallback
const MOCK_SEED_FEES: readonly FeeScheduleItem[] = [
  {
    code: "CAR",
    name_en: "Caries Assessment & Dressing",
    name_si: "දත් ක්ෂය පරීක්ෂාව සහ ආලේපනය",
    name_ta: "பல் சிதைவு பரிசோதனை மற்றும் சிகிச்சை",
    default_fee_lkr: 3500,
    default_visit_stage: 1,
  },
  {
    code: "RCT",
    name_en: "Root Canal Therapy",
    name_si: "මූල නාල ප්‍රතිකාරය (RCT)",
    name_ta: "வேர் கால்வாய் சிகிச்சை (RCT)",
    default_fee_lkr: 18000,
    default_visit_stage: 1,
  },
  {
    code: "CRN",
    name_en: "Zirconia Crown",
    name_si: "සර්කෝනියා කිරීටය (Crown)",
    name_ta: "சிர்கோனியா கிரீடம் (Crown)",
    default_fee_lkr: 24000,
    default_visit_stage: 3,
  },
  {
    code: "SCL",
    name_en: "Scaling & Polishing",
    name_si: "දත් පිරිසිදු කිරීම සහ ඔප දැමීම",
    name_ta: "பல் சுத்தம் மற்றும் மெருகூட்டல்",
    default_fee_lkr: 4500,
    default_visit_stage: 1,
  },
  {
    code: "FIL",
    name_en: "Composite Filling",
    name_si: "කොම්පොසිට් දත් පිරවුම",
    name_ta: "காம்போசிட் பல் நிரப்புதல்",
    default_fee_lkr: 5500,
    default_visit_stage: 1,
  },
  {
    code: "EXT",
    name_en: "Simple Extraction",
    name_si: "සාමාන්‍ය දත් ගැලවීම",
    name_ta: "எளிய பல் எடுத்தல்",
    default_fee_lkr: 4000,
    default_visit_stage: 1,
  },
  {
    code: "CBU",
    name_en: "Core Build-Up (Post-RCT)",
    name_si: "දත් මූල ශක්තිමත් කිරීම (Core Build-Up)",
    name_ta: "பல் மைய கட்டமைப்பு (Core Build-Up)",
    default_fee_lkr: 6500,
    default_visit_stage: 2,
  },
  {
    code: "XRAY",
    name_en: "Intraoral Periapical X-Ray",
    name_si: "දන්ත එක්ස්-රේ පරීක්ෂාව",
    name_ta: "பல் எக்ஸ்-ரே பரிசோதனை",
    default_fee_lkr: 2000,
    default_visit_stage: 1,
  },
  {
    code: "CON",
    name_en: "Clinical Consultation",
    name_si: "වෛද්‍ය උපදේශනය",
    name_ta: "மருத்துவ ஆலோசனை",
    default_fee_lkr: 1500,
    default_visit_stage: 1,
  },
  {
    code: "PFM",
    name_en: "Porcelain-Fused-to-Metal Crown",
    name_si: "PFM දන්ත කිරීටය",
    name_ta: "PFM பல் கிரீடம்",
    default_fee_lkr: 16500,
    default_visit_stage: 3,
  },
  {
    code: "SEXT",
    name_en: "Surgical Extraction (Impacted)",
    name_si: "ශල්‍ය දත් ගැලවීම",
    name_ta: "அறுவை சிகிச்சை பல் எடுத்தல்",
    default_fee_lkr: 14000,
    default_visit_stage: 1,
  },
  {
    code: "TMP",
    name_en: "Temporary Crown / Dressing",
    name_si: "තාවකාලික කිරීටය",
    name_ta: "தற்காலிக கிரீடம்",
    default_fee_lkr: 3000,
    default_visit_stage: 2,
  },
  {
    code: "GIC",
    name_en: "GIC Restoration (Temporary/Base)",
    name_si: "GIC දත් පිරවුම",
    name_ta: "GIC பல் நிரப்புதல்",
    default_fee_lkr: 4000,
    default_visit_stage: 1,
  },
  {
    code: "FLR",
    name_en: "Fluoride Varnish Application",
    name_si: "ෆ්ලෝරයිඩ් ආලේපනය",
    name_ta: "ஃப்ளூரைடு பூச்சு",
    default_fee_lkr: 2500,
    default_visit_stage: 1,
  },
  {
    code: "WHT",
    name_en: "In-Clinic Teeth Whitening",
    name_si: "දත් සුදු කිරීමේ ප්‍රතිකාරය",
    name_ta: "பல் வெண்மையாக்கும் சிகிச்சை",
    default_fee_lkr: 28000,
    default_visit_stage: 2,
  },
  {
    code: "DEN",
    name_en: "Single-Arch Acrylic Denture",
    name_si: "ඇක්‍රිලික් කෘතිම දත් පෙළ",
    name_ta: "செயற்கை பல் வரிசை (Acrylic)",
    default_fee_lkr: 22000,
    default_visit_stage: 3,
  },
];

const MOCK_SEED_PATIENTS: Record<string, Patient> = {
  p_001: {
    id: "p_001",
    full_name: "Kasun Perera",
    phone: "94770000101",
    preferred_lang: "si",
    allergy_note: "Penicillin",
    status: "in_chair",
    chair_id: "Chair 01",
    created_at: "2026-12-29T09:15:00Z",
  },
  p_002: {
    id: "p_002",
    full_name: "Nethmi Jayawardena",
    phone: "94770000102",
    preferred_lang: "en",
    allergy_note: null,
    status: "waiting",
    chair_id: "Chair 01",
    created_at: "2026-12-29T09:25:00Z",
  },
  p_003: {
    id: "p_003",
    full_name: "Arjun Sivakumar",
    phone: "94770000103",
    preferred_lang: "ta",
    allergy_note: "Ibuprofen / NSAIDs",
    status: "waiting",
    chair_id: "Chair 02",
    created_at: "2026-12-29T09:32:00Z",
  },
  p_004: {
    id: "p_004",
    full_name: "Dineth Silva",
    phone: "94770000104",
    preferred_lang: "si",
    allergy_note: null,
    status: "in_chair",
    chair_id: "Chair 02",
    created_at: "2026-12-29T09:40:00Z",
  },
  p_005: {
    id: "p_005",
    full_name: "Fathima Nizam",
    phone: "94770000105",
    preferred_lang: "en",
    allergy_note: "Latex",
    status: "waiting",
    chair_id: "Chair 01",
    created_at: "2026-12-29T09:50:00Z",
  },
  p_006: {
    id: "p_006",
    full_name: "Tharushi Fernando",
    phone: "94770000106",
    preferred_lang: "si",
    allergy_note: null,
    status: "completed",
    chair_id: "Chair 01",
    created_at: "2026-12-29T08:30:00Z",
  },
  p_007: {
    id: "p_007",
    full_name: "Praveen Rajapaksha",
    phone: "94770000107",
    preferred_lang: "en",
    allergy_note: null,
    status: "completed",
    chair_id: "Chair 02",
    created_at: "2026-12-29T08:45:00Z",
  },
  p_008: {
    id: "p_008",
    full_name: "Priya Subramaniam",
    phone: "94770000108",
    preferred_lang: "ta",
    allergy_note: "Sulfa drugs",
    status: "waiting",
    chair_id: "Chair 02",
    created_at: "2026-12-29T10:02:00Z",
  },
};

// Primary demo plan matching backend/app/core/seed.py for p_001:
// Tooth 16: RCT (18,000, V1), CBU (6,500, V2), CRN (24,000, V3); Tooth 37: SCL (4,500, V1)
// Visits: 22,500 / 6,500 / 24,000 — Total: 53,000
const PRIMARY_DEMO_FINDINGS: readonly ToothFinding[] = [
  {
    id: "f_001",
    consultation_id: "c_001",
    tooth_fdi: 16,
    surface: "distal",
    condition: "deep caries",
    procedure_code: "RCT",
    fee_lkr: 18000,
    visit_stage: 1,
    confidence: 0.94,
    confirmed: true,
  },
  {
    id: "f_002",
    consultation_id: "c_001",
    tooth_fdi: 16,
    surface: "occlusal",
    condition: "post-rct reinforcement",
    procedure_code: "CBU",
    fee_lkr: 6500,
    visit_stage: 2,
    confidence: 0.9,
    confirmed: true,
  },
  {
    id: "f_003",
    consultation_id: "c_001",
    tooth_fdi: 16,
    surface: "full",
    condition: "post-rct crown",
    procedure_code: "CRN",
    fee_lkr: 24000,
    visit_stage: 3,
    confidence: 0.92,
    confirmed: true,
  },
  {
    id: "f_004",
    consultation_id: "c_001",
    tooth_fdi: 37,
    surface: "buccal",
    condition: "mild calculus",
    procedure_code: "SCL",
    fee_lkr: 4500,
    visit_stage: 1,
    confidence: 0.89,
    confirmed: true,
  },
];

const SEED_CLINICAL_PLANS: Record<
  string,
  { findings: readonly ToothFinding[]; quote: Quote }
> = {
  p_001: {
    findings: PRIMARY_DEMO_FINDINGS,
    quote: {
      id: "q_001",
      patient_id: "p_001",
      total_lkr: 53000,
      adjustment_lkr: 0,
      installment_split: true,
      visit1_lkr: 22500,
      visit2_lkr: 6500,
      visit3_lkr: 24000,
      is_locked: true,
      approved_at: "2026-12-29T09:21:00Z",
    },
  },
  p_006: {
    findings: [
      {
        id: "f_005",
        consultation_id: "c_002",
        tooth_fdi: 46,
        surface: "occlusal",
        condition: "moderate caries",
        procedure_code: "FIL",
        fee_lkr: 5500,
        visit_stage: 1,
        confidence: 0.95,
        confirmed: true,
      },
    ],
    quote: {
      id: "q_002",
      patient_id: "p_006",
      total_lkr: 5500,
      adjustment_lkr: 0,
      installment_split: false,
      visit1_lkr: 5500,
      visit2_lkr: 0,
      visit3_lkr: 0,
      is_locked: true,
      approved_at: "2026-12-29T08:40:00Z",
    },
  },
  p_007: {
    findings: [
      {
        id: "f_006",
        consultation_id: "c_003",
        tooth_fdi: 31,
        surface: "lingual",
        condition: "mild calculus",
        procedure_code: "SCL",
        fee_lkr: 4500,
        visit_stage: 1,
        confidence: 0.91,
        confirmed: true,
      },
    ],
    quote: {
      id: "q_003",
      patient_id: "p_007",
      total_lkr: 4500,
      adjustment_lkr: 0,
      installment_split: false,
      visit1_lkr: 4500,
      visit2_lkr: 0,
      visit3_lkr: 0,
      is_locked: true,
      approved_at: "2026-12-29T08:55:00Z",
    },
  },
};

export interface HandoutData {
  patient: Patient;
  findings: ToothFinding[];
  quote: Quote;
  feeMap: ReadonlyMap<string, FeeScheduleItem>;
  source: "api" | "mock-fallback";
}

export type HandoutResult =
  | { status: "ok"; data: HandoutData }
  | { status: "not_ready"; patient: Patient }
  | { status: "not_found"; patientId: string };

interface StoredQuoteSnapshot {
  quote: Quote;
  findings: ToothFinding[];
}

function isObjectRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}

function isValidStoredSnapshot(val: unknown): val is StoredQuoteSnapshot {
  if (!isObjectRecord(val)) return false;
  if (!isObjectRecord(val.quote) || !Array.isArray(val.findings)) return false;
  return (
    typeof val.quote.total_lkr === "number" &&
    typeof val.quote.visit1_lkr === "number" &&
    val.findings.length > 0
  );
}

/**
 * Optional client-side M4 -> M5 bridge: if M4 stores a locked quote snapshot in
 * sessionStorage/localStorage under `dentflow_quote_${patientId}`, read it safely.
 */
function readM4ClientSnapshot(patientId: string): StoredQuoteSnapshot | null {
  if (typeof window === "undefined") return null;
  const key = `dentflow_quote_${patientId}`;
  try {
    const raw =
      window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidStoredSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function buildFeeMap(
  items: readonly FeeScheduleItem[]
): ReadonlyMap<string, FeeScheduleItem> {
  const map = new Map<string, FeeScheduleItem>();
  for (const item of items) {
    map.set(item.code.trim().toUpperCase(), item);
  }
  return map;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 12000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

function resolveFallbackPlanForPatient(patient: Patient): {
  findings: ToothFinding[];
  quote: Quote;
} | null {
  const m4Snapshot = readM4ClientSnapshot(patient.id);
  if (m4Snapshot) {
    return {
      findings: m4Snapshot.findings.map((f) => ({ ...f })),
      quote: { ...m4Snapshot.quote, patient_id: patient.id },
    };
  }

  const seeded = SEED_CLINICAL_PLANS[patient.id];
  if (seeded) {
    return {
      findings: seeded.findings.map((f) => ({ ...f })),
      quote: { ...seeded.quote },
    };
  }

  // Never fabricate another patient's clinical plan for an uncharted walk-in
  return null;
}

/**
 * Fetches live quote context (`GET /api/v1/quotes/{id}`), patient, and fee schedule
 * (`GET /api/v1/fees`). Returns `not_ready` when a patient has no charted/approved
 * quote yet so another patient's findings are never displayed by mistake.
 */
export async function getHandoutData(
  patientId: string,
  quoteId?: string | null
): Promise<HandoutResult> {
  const cleanId = patientId.trim();
  const cleanQuoteId = quoteId?.trim() || null;
  if (!cleanId) {
    return { status: "not_found", patientId };
  }

  let livePatient: Patient | null = null;
  let liveFees: readonly FeeScheduleItem[] | null = null;
  let liveQuote: Quote | null = null;
  let liveFindings: ToothFinding[] | null = null;
  let quoteEndpointOk = false;

  const quoteUrl = cleanQuoteId
    ? `${API_BASE_URL}/quotes/${encodeURIComponent(cleanId)}?quote_id=${encodeURIComponent(cleanQuoteId)}`
    : `${API_BASE_URL}/quotes/${encodeURIComponent(cleanId)}`;

  const [quoteSettled, patientSettled, feesSettled] = await Promise.allSettled([
    fetchWithTimeout(quoteUrl),
    fetchWithTimeout(`${API_BASE_URL}/queue/${encodeURIComponent(cleanId)}`),
    fetchWithTimeout(`${API_BASE_URL}/fees`),
  ]);

  if (quoteSettled.status === "fulfilled" && quoteSettled.value.ok) {
    quoteEndpointOk = true;
    const ctx = (await quoteSettled.value.json()) as {
      patient?: Patient;
      quote?: Quote | null;
      findings?: ToothFinding[];
    };
    if (ctx.patient) livePatient = ctx.patient;
    if (ctx.quote) liveQuote = ctx.quote;
    if (Array.isArray(ctx.findings) && ctx.findings.length > 0) {
      liveFindings = ctx.findings;
    }
  }

  if (feesSettled.status === "fulfilled" && feesSettled.value.ok) {
    const parsedFees = (await feesSettled.value.json()) as FeeScheduleItem[];
    if (Array.isArray(parsedFees) && parsedFees.length > 0) {
      liveFees = parsedFees;
    }
  }

  if (patientSettled.status === "fulfilled") {
    if (patientSettled.value.status === 404 && !livePatient) {
      return { status: "not_found", patientId: cleanId };
    }
    if (patientSettled.value.ok && !livePatient) {
      livePatient = (await patientSettled.value.json()) as Patient;
    }
  }

  const resolvedPatient = livePatient ?? MOCK_SEED_PATIENTS[cleanId] ?? null;
  if (!resolvedPatient) {
    return { status: "not_found", patientId: cleanId };
  }

  const feeMap = buildFeeMap(liveFees ?? MOCK_SEED_FEES);

  if (liveQuote && liveFindings) {
    return {
      status: "ok",
      data: {
        patient: resolvedPatient,
        findings: liveFindings,
        quote: liveQuote,
        feeMap,
        source: "api",
      },
    };
  }

  // If the backend responded and confirmed no approved quote exists yet, only honor a
  // local post-approve snapshot from this browser session (never substitute seed plans).
  if (quoteEndpointOk) {
    const m4Snapshot = readM4ClientSnapshot(resolvedPatient.id);
    if (!m4Snapshot) {
      return { status: "not_ready", patient: resolvedPatient };
    }
    return {
      status: "ok",
      data: {
        patient: resolvedPatient,
        findings: m4Snapshot.findings.map((f) => ({ ...f })),
        quote: { ...m4Snapshot.quote, patient_id: resolvedPatient.id },
        feeMap,
        source: "mock-fallback",
      },
    };
  }

  const fallbackPlan = resolveFallbackPlanForPatient(resolvedPatient);
  if (!fallbackPlan) {
    return { status: "not_ready", patient: resolvedPatient };
  }

  return {
    status: "ok",
    data: {
      patient: resolvedPatient,
      findings: fallbackPlan.findings,
      quote: fallbackPlan.quote,
      feeMap,
      source: "mock-fallback",
    },
  };
}

export function formatLkr(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toLocaleString("en-LK");
  return amount < 0 ? `- LKR ${formatted}` : `LKR ${formatted}`;
}

export function formatPatientCode(id: string): string {
  return id.toUpperCase();
}

export function formatSriLankaPhoneDisplay(phone: string | null): string | null {
  if (!phone || !phone.trim()) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("94")) {
    return `+${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10 && digits.startsWith("0")) {
    return `+94 ${digits.slice(1, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return phone.trim();
}

export function sanitizeWhatsAppPhone(phone: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) {
    return `94${digits.slice(1)}`;
  }
  return digits;
}

export interface HandoutDates {
  reportDate: string;
  followUpShortDate: string;
  followUpWeekdayDate: string;
  reminderWeekdayDate: string;
}

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const WEEKDAYS_SHORT = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export function formatHandoutDates(isoTimestamp: string | null): HandoutDates {
  const parsed = isoTimestamp ? new Date(isoTimestamp) : new Date();
  const base = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  const visit2 = new Date(base.getTime() + 7 * 24 * 60 * 60 * 1000);
  const reminder = new Date(base.getTime() + 6 * 24 * 60 * 60 * 1000);

  const fmtDayMonth = (d: Date) =>
    `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
  const fmtWeekdayDayMonth = (d: Date) =>
    `${WEEKDAYS_SHORT[d.getUTCDay()]}, ${fmtDayMonth(d)}`;

  return {
    reportDate: `${fmtDayMonth(base)} ${base.getUTCFullYear()}`,
    followUpShortDate: fmtDayMonth(visit2),
    followUpWeekdayDate: fmtWeekdayDayMonth(visit2),
    reminderWeekdayDate: fmtWeekdayDayMonth(reminder),
  };
}

export interface GroupedToothSummary {
  toothFdi: number;
  shortCode: string;
  archNameEn: string;
  archNameSi: string;
  archNameTa: string;
  category: "priority" | "restorative" | "preventive";
  conditionEn: string;
  conditionSi: string;
  conditionTa: string;
  procedures: Array<{
    finding: ToothFinding;
    translation: ProcedureTranslation;
  }>;
  subtotalLkr: number;
}

const CATEGORY_RANK: Record<"priority" | "restorative" | "preventive", number> = {
  priority: 0,
  restorative: 1,
  preventive: 2,
};

export function groupFindingsByTooth(
  findings: readonly ToothFinding[],
  feeMap: ReadonlyMap<string, FeeScheduleItem>
): GroupedToothSummary[] {
  const byTooth = new Map<number, ToothFinding[]>();
  for (const f of findings) {
    const existing = byTooth.get(f.tooth_fdi) ?? [];
    existing.push(f);
    byTooth.set(f.tooth_fdi, existing);
  }

  const summaries: GroupedToothSummary[] = [];

  byTooth.forEach((toothFindings, toothFdi) => {
    const sortedFindings = [...toothFindings].sort(
      (a, b) => a.visit_stage - b.visit_stage
    );
    const procedures = sortedFindings.map((finding) => ({
      finding,
      translation: resolveProcedureLabel(finding.procedure_code, feeMap),
    }));

    let topCategory: "priority" | "restorative" | "preventive" = "preventive";
    for (const p of procedures) {
      if (CATEGORY_RANK[p.translation.category] < CATEGORY_RANK[topCategory]) {
        topCategory = p.translation.category;
      }
    }

    const primaryCondition = translateCondition(
      sortedFindings[0]?.condition ?? "clinical finding"
    );
    const descriptor = getFdiToothDescriptor(toothFdi);
    const subtotalLkr = sortedFindings.reduce((sum, item) => sum + item.fee_lkr, 0);

    summaries.push({
      toothFdi,
      shortCode: descriptor.shortCode,
      archNameEn: descriptor.archNameEn,
      archNameSi: descriptor.archNameSi,
      archNameTa: descriptor.archNameTa,
      category: topCategory,
      conditionEn: primaryCondition.en,
      conditionSi: primaryCondition.si,
      conditionTa: primaryCondition.ta,
      procedures,
      subtotalLkr,
    });
  });

  return summaries.sort(
    (a, b) =>
      CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category] ||
      a.toothFdi - b.toothFdi
  );
}

export interface VisitLineItem {
  id: string;
  toothFdi: number;
  code: string;
  plainEn: string;
  plainSi: string;
  plainTa: string;
  feeLkr: number;
}

export interface VisitRoadmapGroup {
  stage: VisitStage;
  subtotalLkr: number;
  summaryTitleEn: string;
  summaryTitleSi: string;
  summaryTitleTa: string;
  items: VisitLineItem[];
}

export function groupFindingsByVisit(
  findings: readonly ToothFinding[],
  quote: Quote,
  feeMap: ReadonlyMap<string, FeeScheduleItem>
): VisitRoadmapGroup[] {
  const stageTotals: Record<VisitStage, number> = {
    1: quote.visit1_lkr,
    2: quote.visit2_lkr,
    3: quote.visit3_lkr,
  };

  const stages: VisitStage[] = [1, 2, 3];
  const groups: VisitRoadmapGroup[] = [];

  for (const stage of stages) {
    const stageFindings = findings.filter((f) => f.visit_stage === stage);
    const subtotal = stageTotals[stage];
    if (stageFindings.length === 0 && subtotal <= 0) {
      continue;
    }

    const items: VisitLineItem[] = stageFindings.map((f, idx) => {
      const tr = resolveProcedureLabel(f.procedure_code, feeMap);
      return {
        id: f.id ?? `v${stage}_${f.tooth_fdi}_${tr.code}_${idx}`,
        toothFdi: f.tooth_fdi,
        code: tr.code,
        plainEn: tr.name_en,
        plainSi: tr.name_si,
        plainTa: tr.name_ta,
        feeLkr: f.fee_lkr,
      };
    });

    const uniqueNamesEn = Array.from(new Set(items.map((i) => i.plainEn)));
    const uniqueNamesSi = Array.from(new Set(items.map((i) => i.plainSi)));
    const uniqueNamesTa = Array.from(new Set(items.map((i) => i.plainTa)));

    groups.push({
      stage,
      subtotalLkr: subtotal > 0 ? subtotal : items.reduce((s, i) => s + i.feeLkr, 0),
      summaryTitleEn: uniqueNamesEn.join(" & "),
      summaryTitleSi: uniqueNamesSi.join(" සහ "),
      summaryTitleTa: uniqueNamesTa.join(" & "),
      items,
    });
  }

  return groups;
}

/**
 * Generates a clean text-only WhatsApp summary matching the selected language (EN, SI+EN, TA+EN).
 */
export function buildWhatsAppSummaryText(
  data: HandoutData,
  lang: LanguageCode
): string {
  const ui = HANDOUT_UI_STRINGS[lang];
  const dates = formatHandoutDates(data.quote.approved_at ?? data.patient.created_at);
  const toothGroups = groupFindingsByTooth(data.findings, data.feeMap);
  const visitGroups = groupFindingsByVisit(data.findings, data.quote, data.feeMap);
  const hasMultiVisit = visitGroups.some((v) => v.stage >= 2);
  const aftercare = buildAftercareChecklist(
    hasMultiVisit ? dates.followUpWeekdayDate : null,
    hasMultiVisit
  );

  const lines: string[] = [];
  lines.push(`*${ui.clinicName} — ${ui.clinicLocation}*`);
  lines.push(
    `${data.patient.full_name} (${formatPatientCode(data.patient.id)}) · ${dates.reportDate}`
  );
  if (lang !== "en") {
    lines.push(ui.mobileGreetingBanner(data.patient.full_name));
  }
  lines.push("");

  lines.push("*Clinical Findings & Procedures:*");
  for (const tg of toothGroups) {
    const procText = tg.procedures
      .map((p) => {
        const localized =
          lang === "si"
            ? ` (${p.translation.name_si})`
            : lang === "ta"
              ? ` (${p.translation.name_ta})`
              : "";
        return `${p.translation.code} — ${p.translation.name_en}${localized}`;
      })
      .join("; ");
    lines.push(`• Tooth ${tg.toothFdi} (${tg.shortCode}): ${tg.conditionEn} → ${procText}`);
  }
  lines.push("");

  lines.push("*LKR Treatment Roadmap:*");
  for (const vg of visitGroups) {
    const prefix = ui.visitStagePrefix(vg.stage, dates.followUpShortDate);
    const stageHeader = prefix.secondary
      ? `${prefix.primary} / ${prefix.secondary}`
      : prefix.primary;
    lines.push(`• ${stageHeader}: ${formatLkr(vg.subtotalLkr)}`);
    for (const item of vg.items) {
      const sub =
        lang === "si"
          ? ` (${item.plainSi})`
          : lang === "ta"
            ? ` (${item.plainTa})`
            : "";
      lines.push(
        `   - Tooth ${item.toothFdi}: ${item.code} — ${item.plainEn}${sub} (${formatLkr(item.feeLkr)})`
      );
    }
  }
  if (data.quote.adjustment_lkr !== 0) {
    lines.push(`• ${ui.adjustmentLabel}: ${formatLkr(data.quote.adjustment_lkr)}`);
  }
  lines.push(`*${ui.totalPlanLabel}: ${formatLkr(data.quote.total_lkr)}*`);
  lines.push("");

  lines.push("*Aftercare Checklist:*");
  for (const ac of aftercare) {
    if (lang === "si") {
      lines.push(`• ${ac.en} — ${ac.si}`);
    } else if (lang === "ta") {
      lines.push(`• ${ac.en} — ${ac.ta}`);
    } else {
      lines.push(`• ${ac.en}`);
    }
  }
  lines.push("");
  lines.push(`${ui.dentistName} ${ui.dentistReg} | ${ui.clinicTel}`);

  return lines.join("\n");
}

export function buildWhatsAppShareUrl(
  phone: string | null,
  summaryText: string
): string {
  const cleanPhone = sanitizeWhatsAppPhone(phone);
  const encoded = encodeURIComponent(summaryText);
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
