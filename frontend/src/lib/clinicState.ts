import type { ToothFinding, UserRole } from "./types";

const SESSION_KEY = "dentflow_clinic_session";
const DRAFT_PREFIX = "dentflow_draft_";
const TIMER_PREFIX = "dentflow_timer_";

export interface ClinicSession {
  clinicName: string;
  chairId: string;
  role: UserRole;
}

export const CLINIC_CHAIRS: { chairId: string; label: string; clinicName: string }[] = [
  {
    chairId: "Chair 01",
    label: "Perera Dental Care – Nugegoda (Chair 01)",
    clinicName: "Perera Dental Care – Nugegoda",
  },
  {
    chairId: "Chair 02",
    label: "Perera Dental Care – Nugegoda (Chair 02)",
    clinicName: "Perera Dental Care – Nugegoda",
  },
];

export const DEFAULT_SESSION: ClinicSession = {
  clinicName: "Perera Dental Care – Nugegoda",
  chairId: "Chair 01",
  role: "dentist",
};

export function loadClinicSession(): ClinicSession {
  if (typeof window === "undefined") return DEFAULT_SESSION;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return DEFAULT_SESSION;
    const parsed = JSON.parse(raw) as Partial<ClinicSession>;
    return {
      clinicName: parsed.clinicName || DEFAULT_SESSION.clinicName,
      chairId: parsed.chairId || DEFAULT_SESSION.chairId,
      role: parsed.role === "receptionist" ? "receptionist" : "dentist",
    };
  } catch {
    return DEFAULT_SESSION;
  }
}

export function saveClinicSession(session: ClinicSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export interface ChartDraft {
  patientId: string;
  transcript: string;
  findings: ToothFinding[];
  elapsedSeconds: number;
  updatedAt: string;
}

export function loadChartDraft(patientId: string): ChartDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(`${DRAFT_PREFIX}${patientId}`);
    if (!raw) return null;
    return JSON.parse(raw) as ChartDraft;
  } catch {
    return null;
  }
}

export function saveChartDraft(draft: ChartDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      `${DRAFT_PREFIX}${draft.patientId}`,
      JSON.stringify(draft)
    );
  } catch {
    // ignore storage quota errors
  }
}

export function loadTimerStart(patientId: string): number | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(`${TIMER_PREFIX}${patientId}`);
  const parsed = raw ? Number(raw) : NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  // Clear abandoned timers older than 30 min so stale tabs never pollute KPI metrics
  if (Date.now() - parsed > 30 * 60 * 1000) {
    window.sessionStorage.removeItem(`${TIMER_PREFIX}${patientId}`);
    return null;
  }
  return parsed;
}

export function saveTimerStart(patientId: string, startMs: number): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(`${TIMER_PREFIX}${patientId}`, String(startMs));
}

export function clearTimerStart(patientId: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(`${TIMER_PREFIX}${patientId}`);
}
