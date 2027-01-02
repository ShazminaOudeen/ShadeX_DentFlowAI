import {
  API_BASE_URL,
  type FeeScheduleItem,
  type FollowUp,
  type LanguageCode,
  type Patient,
  type PatientStatus,
  type Quote,
  type ToothFinding,
  type VisitStage,
  type VoiceParseResponse,
} from "./types";

export interface ConsultationHistoryItem {
  id: string;
  patient_id: string;
  raw_transcript: string;
  elapsed_seconds: number;
  created_at: string;
  findings: ToothFinding[];
}

export interface PatientHistoryResponse {
  patient: Patient;
  consultations: ConsultationHistoryItem[];
  quotes: Quote[];
  follow_ups: FollowUp[];
}

export interface SampleVoiceClip {
  id: string;
  title: string;
  description: string;
  expected_low_confidence: boolean;
  transcript: string;
  transcripts?: Partial<Record<LanguageCode, string>>;
  audio_urls?: Partial<Record<LanguageCode, string>>;
}

export interface CreateWalkInPayload {
  full_name: string;
  phone?: string | null;
  preferred_lang: LanguageCode;
  allergy_note?: string | null;
  chair_id: string;
}

export interface QuoteContext {
  patient: Patient;
  quote: Quote | null;
  findings: ToothFinding[];
  elapsed_seconds: number;
}

export interface QuoteItemPayload {
  id?: string;
  tooth_fdi: number;
  surface: string;
  condition: string;
  procedure_code: string;
  fee_lkr: number;
  visit_stage: VisitStage;
  confidence: number;
  confirmed: boolean;
}

export interface ApproveQuotePayload {
  patient_id: string;
  total_lkr: number;
  adjustment_lkr: number;
  installment_split: boolean;
  visit1_lkr: number;
  visit2_lkr: number;
  visit3_lkr: number;
  is_locked: boolean;
  elapsed_seconds?: number;
  items: QuoteItemPayload[];
}

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });

    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        if (body?.detail) detail = String(body.detail);
      } catch {
        // ignore JSON parse errors on error body
      }
      throw new ApiError(detail, res.status);
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("Server took too long to respond. Please retry.");
    }
    throw new ApiError(
      "Unable to reach the DentFlow AI API. Check your connection or backend."
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchQueue(
  status: "all" | PatientStatus = "all"
): Promise<Patient[]> {
  return requestJson<Patient[]>(`/queue?status=${encodeURIComponent(status)}`);
}

export async function fetchPatient(patientId: string): Promise<Patient> {
  return requestJson<Patient>(`/queue/${encodeURIComponent(patientId)}`);
}

export async function createWalkIn(
  payload: CreateWalkInPayload
): Promise<Patient> {
  return requestJson<Patient>("/queue", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePatientStatus(
  patientId: string,
  status: PatientStatus
): Promise<Patient> {
  return requestJson<Patient>(`/queue/${encodeURIComponent(patientId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function fetchFees(): Promise<FeeScheduleItem[]> {
  return requestJson<FeeScheduleItem[]>("/fees");
}

export async function updateFees(
  items: FeeScheduleItem[]
): Promise<FeeScheduleItem[]> {
  return requestJson<FeeScheduleItem[]>("/fees", {
    method: "PUT",
    body: JSON.stringify(items),
  });
}

export async function fetchPatientHistory(
  patientId: string
): Promise<PatientHistoryResponse> {
  return requestJson<PatientHistoryResponse>(
    `/patients/${encodeURIComponent(patientId)}/history`
  );
}

export async function fetchSampleVoiceClips(): Promise<SampleVoiceClip[]> {
  return requestJson<SampleVoiceClip[]>("/voice/samples");
}

export async function parseVoiceTranscript(
  patientId: string,
  transcript: string
): Promise<VoiceParseResponse> {
  return requestJson<VoiceParseResponse>("/voice/parse", {
    method: "POST",
    body: JSON.stringify({ patient_id: patientId, transcript }),
  });
}

export function fetchQuoteContext(patientId: string): Promise<QuoteContext> {
  return requestJson<QuoteContext>(`/quotes/${encodeURIComponent(patientId)}`);
}

export function approveQuote(payload: ApproveQuotePayload): Promise<Quote> {
  return requestJson<Quote>("/quotes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export const FALLBACK_FEES: FeeScheduleItem[] = [
  { code: "CAR", name_en: "Caries Assessment & Dressing", name_si: "දත් ක්ෂය පරීක්ෂාව සහ ආලේපනය", name_ta: "பல் சிதைவு பரிசோதனை", default_fee_lkr: 3500, default_visit_stage: 1 },
  { code: "RCT", name_en: "Root Canal Therapy", name_si: "මූල නාල ප්‍රතිකාරය (RCT)", name_ta: "வேர் கால்வாய் சிகிச்சை (RCT)", default_fee_lkr: 18000, default_visit_stage: 1 },
  { code: "CRN", name_en: "Zirconia Crown", name_si: "සර්කෝනියා කිරීටය (Crown)", name_ta: "சிர்கோனியா கிரீடம் (Crown)", default_fee_lkr: 24000, default_visit_stage: 3 },
  { code: "SCL", name_en: "Scaling & Polishing", name_si: "දත් පිරිසිදු කිරීම", name_ta: "பல் சுத்தம்", default_fee_lkr: 4500, default_visit_stage: 1 },
  { code: "FIL", name_en: "Composite Filling", name_si: "කොම්පොසිට් දත් පිරවුම", name_ta: "காம்போசிட் பல் நிரப்புதல்", default_fee_lkr: 5500, default_visit_stage: 1 },
  { code: "EXT", name_en: "Simple Extraction", name_si: "සාමාන්‍ය දත් ගැලවීම", name_ta: "எளிய பல் எடுத்தல்", default_fee_lkr: 4000, default_visit_stage: 1 },
  { code: "CBU", name_en: "Core Build-Up (Post-RCT)", name_si: "දත් මූල ශක්තිමත් කිරීම", name_ta: "பல் மைய கட்டமைப்பு", default_fee_lkr: 6500, default_visit_stage: 2 },
  { code: "XRAY", name_en: "Intraoral Periapical X-Ray", name_si: "දන්ත එක්ස්-රේ", name_ta: "பல் எக்ஸ்-ரே", default_fee_lkr: 2000, default_visit_stage: 1 },
];

export const FALLBACK_SAMPLES: SampleVoiceClip[] = [
  {
    id: "sample_rct_crown",
    title: "RCT + Zirconia Crown & Scaling",
    description: "Maps Tooth 16 (RCT + CRN) and Tooth 37 (SCL).",
    expected_low_confidence: false,
    transcript:
      "Upper right 6 deep distal caries, advise RCT and zirconia crown. Lower left 7 mild calculus, schedule scaling.",
    transcripts: {
      en: "Upper right 6 deep distal caries, advise RCT and zirconia crown. Lower left 7 mild calculus, schedule scaling.",
      si: "ඉහළ දකුණු 6 දතේ ගැඹුරු ක්ෂය වීමක්, RCT සහ සර්කෝනියා කිරීටයක් නිර්දේශ කරන්න. පහළ වම් 7 දතට ස්කේලින් දාන්න.",
      ta: "மேல் வலது 6-ஆம் பல்லில் ஆழமான சிதைவு, RCT மற்றும் சிர்கோனியா கிரீடம் பரிந்துரைக்கவும். கீழ் இடது 7-ஆம் பல்லுக்கு ஸ்கேலிங் திட்டமிடவும்.",
    },
    audio_urls: {
      en: "/samples/rct_en.ogg",
      si: "/samples/rct_si.ogg",
      ta: "/samples/rct_ta.ogg",
    },
  },
  {
    id: "sample_scaling_filling",
    title: "Scaling & Composite Filling",
    description: "Maps Tooth 31 (SCL) and Tooth 26 (FIL).",
    expected_low_confidence: false,
    transcript:
      "Lower left 1 mild calculus, schedule scaling and polishing. Upper left 6 occlusal caries, advise composite filling.",
    transcripts: {
      en: "Lower left 1 mild calculus, schedule scaling and polishing. Upper left 6 occlusal caries, advise composite filling.",
      si: "පහළ වම් 1 දතේ මෘදු ටාටාර්, ස්කේලින් දාන්න. ඉහළ වම් 6 දතේ ක්ෂය වීමක්, කොම්පොසිට් පිරවුමක් කරන්න.",
      ta: "கீழ் இடது 1-ஆம் பல்லில் லேசான கல் படிவு, ஸ்கேலிங் செய்யவும். மேல் இடது 6-ஆம் பல்லில் சிதைவு, காம்போசிட் நிரப்புதல் போடவும்.",
    },
    audio_urls: {
      en: "/samples/scl_en.ogg",
      si: "/samples/scl_si.ogg",
      ta: "/samples/scl_ta.ogg",
    },
  },
  {
    id: "sample_low_confidence",
    title: "Ambiguous Input (Low-Confidence Demo)",
    description: "Triggers the yellow Recovery Banner for manual override.",
    expected_low_confidence: true,
    transcript:
      "Patient says something hurts near the back tooth, maybe needs a filling or checkup, hard to see clearly.",
    transcripts: {
      en: "Patient says something hurts near the back tooth, maybe needs a filling or checkup, hard to see clearly.",
      si: "පිටුපස දතක් රිදෙනවා කියලා රෝගියා කියනවා, පිරවුමක් ඕන වෙන්න පුළුවන්, හරියටම පේන්නේ නැහැ.",
      ta: "பின்னால் உள்ள பல்லில் வலி என்கிறார், நிரப்புதல் தேவைப்படலாம், சரியாகத் தெரியவில்லை.",
    },
    audio_urls: {
      en: "/samples/low_en.ogg",
      si: "/samples/low_si.ogg",
      ta: "/samples/low_ta.ogg",
    },
  },
];

export function formatLkr(amount: number): string {
  return `LKR ${Math.round(amount).toLocaleString("en-LK")}`;
}

export function formatLangBadge(lang: LanguageCode): string {
  if (lang === "si") return "EN / SI";
  if (lang === "ta") return "EN / TA";
  return "EN";
}

/** Deterministic offline fallback matching M2 backend logic if network drops. */
export function localFallbackParse(transcript: string): VoiceParseResponse {
  const lower = transcript.toLowerCase();
  const findings: ToothFinding[] = [];

  if (lower.includes("upper right 6") || lower.includes("ur6") || lower.includes("16")) {
    if (lower.includes("rct") || lower.includes("root canal")) {
      findings.push({
        tooth_fdi: 16,
        surface: lower.includes("distal") ? "distal" : "occlusal",
        condition: lower.includes("deep") ? "deep distal caries" : "deep caries",
        procedure_code: "RCT",
        fee_lkr: 18000,
        visit_stage: 1,
        confidence: 0.91,
      });
    }
    if (lower.includes("crown") || lower.includes("zirconia")) {
      findings.push({
        tooth_fdi: 16,
        surface: "full",
        condition: "post-rct crown",
        procedure_code: "CRN",
        fee_lkr: 24000,
        visit_stage: 3,
        confidence: 0.89,
      });
    }
  }
  if (lower.includes("lower left 7") || lower.includes("ll7") || lower.includes("37")) {
    if (lower.includes("scaling") || lower.includes("calculus")) {
      findings.push({
        tooth_fdi: 37,
        surface: "buccal",
        condition: "mild calculus",
        procedure_code: "SCL",
        fee_lkr: 4500,
        visit_stage: 1,
        confidence: 0.88,
      });
    }
  }
  if (lower.includes("lower left 1") || lower.includes("ll1") || lower.includes("31")) {
    findings.push({
      tooth_fdi: 31,
      surface: "lingual",
      condition: "mild calculus",
      procedure_code: "SCL",
      fee_lkr: 4500,
      visit_stage: 1,
      confidence: 0.88,
    });
  }
  if (lower.includes("upper left 6") || lower.includes("ul6") || lower.includes("26")) {
    findings.push({
      tooth_fdi: 26,
      surface: "occlusal",
      condition: "caries",
      procedure_code: "FIL",
      fee_lkr: 5500,
      visit_stage: 1,
      confidence: 0.86,
    });
  }

  return {
    engine: "regex-fallback",
    low_confidence: findings.length === 0,
    findings,
  };
}
