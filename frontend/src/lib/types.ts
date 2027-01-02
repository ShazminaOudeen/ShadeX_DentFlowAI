// Shared DentFlow AI data contract (matches Detailed Module Specs M1-M6)

export type LanguageCode = "en" | "si" | "ta";

export type ProcedureCode = "CAR" | "RCT" | "CRN" | "SCL" | "FIL" | "EXT";

export type PatientStatus = "waiting" | "in_chair" | "completed";

export type FollowUpStatus = "advised" | "scheduled" | "completed";

export type VisitStage = 1 | 2 | 3;

export type UserRole = "dentist" | "receptionist";

export const VALID_FDI_TEETH: readonly number[] = [
  18, 17, 16, 15, 14, 13, 12, 11,
  21, 22, 23, 24, 25, 26, 27, 28,
  48, 47, 46, 45, 44, 43, 42, 41,
  31, 32, 33, 34, 35, 36, 37, 38,
];

export const PROCEDURE_LABELS_EN: Record<ProcedureCode, string> = {
  CAR: "Caries",
  RCT: "Root Canal Therapy",
  CRN: "Zirconia Crown",
  SCL: "Scaling & Polishing",
  FIL: "Composite Filling",
  EXT: "Extraction",
};

export interface Patient {
  id: string;
  full_name: string;
  phone: string | null;
  preferred_lang: LanguageCode;
  allergy_note: string | null;
  status: PatientStatus;
  chair_id: string;
  created_at: string;
  has_quote?: boolean;
}

export interface FeeScheduleItem {
  code: ProcedureCode | string;
  name_en: string;
  name_si: string;
  name_ta: string;
  default_fee_lkr: number;
  default_visit_stage: VisitStage;
}

export interface ToothFinding {
  id?: string;
  consultation_id?: string;
  tooth_fdi: number;
  surface: string;
  condition: string;
  procedure_code: ProcedureCode | string;
  fee_lkr: number;
  visit_stage: VisitStage;
  confidence: number;
  confirmed?: boolean;
}

export interface VoiceParseResponse {
  engine: "gemini-flash" | "groq-llm" | "regex-fallback";
  low_confidence: boolean;
  findings: ToothFinding[];
}

export interface Quote {
  id: string;
  patient_id: string;
  total_lkr: number;
  adjustment_lkr: number;
  installment_split: boolean;
  visit1_lkr: number;
  visit2_lkr: number;
  visit3_lkr: number;
  is_locked: boolean;
  approved_at: string | null;
}

export interface FollowUp {
  id: string;
  patient_id: string;
  quote_id: string;
  status: FollowUpStatus;
  next_visit_label: string;
  last_reminded_at: string | null;
}

export const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "") +
  "/api/v1";
