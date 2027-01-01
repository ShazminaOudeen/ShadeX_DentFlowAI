// Trilingual dictionary & WhatsApp helpers for DentFlow AI (Module M6 — Screen 5)
// Extracted to followupI18n.ts so Module M5's src/lib/i18n.ts stays untouched.
// NOTE: All Sinhala ("si") and Tamil ("ta") strings below are drafts — needs human review
// by native speakers before pilot launch (Module M6.4).

import type { FollowUpStatus, LanguageCode, VisitStage } from "@/lib/types";

export interface ProcedureCopy {
  code: string;
  en: string;
  si: string; // needs human review
  ta: string; // needs human review
}

// Reuses the exact procedure names from backend/app/core/seed.py (16 procedures).
export const PROCEDURES_I18N: Record<string, ProcedureCopy> = {
  CAR: {
    code: "CAR",
    en: "Caries Assessment & Dressing",
    si: "දත් ක්ෂය පරීක්ෂාව සහ ආලේපනය", // needs human review
    ta: "பல் சிதைவு பரிசோதனை மற்றும் சிகிச்சை", // needs human review
  },
  RCT: {
    code: "RCT",
    en: "Root Canal Therapy",
    si: "මූල නාල ප්‍රතිකාරය (RCT)", // needs human review
    ta: "வேர் கால்வாய் சிகிச்சை (RCT)", // needs human review
  },
  CRN: {
    code: "CRN",
    en: "Zirconia Crown",
    si: "සර්කෝනියා කිරීටය (Crown)", // needs human review
    ta: "சிர்கோனியா கிரீடம் (Crown)", // needs human review
  },
  SCL: {
    code: "SCL",
    en: "Scaling & Polishing",
    si: "දත් පිරිසිදු කිරීම සහ ඔප දැමීම", // needs human review
    ta: "பல் சுத்தம் மற்றும் மெருகூட்டல்", // needs human review
  },
  FIL: {
    code: "FIL",
    en: "Composite Filling",
    si: "කොම්පොසිට් දත් පිරවුම", // needs human review
    ta: "காம்போசிட் பல் நிரப்புதல்", // needs human review
  },
  EXT: {
    code: "EXT",
    en: "Simple Extraction",
    si: "සාමාන්‍ය දත් ගැලවීම", // needs human review
    ta: "எளிய பல் எடுத்தல்", // needs human review
  },
  CBU: {
    code: "CBU",
    en: "Core Build-Up (Post-RCT)",
    si: "දත් මූල ශක්තිමත් කිරීම (Core Build-Up)", // needs human review
    ta: "பல் மைய கட்டமைப்பு (Core Build-Up)", // needs human review
  },
  XRAY: {
    code: "XRAY",
    en: "Intraoral Periapical X-Ray",
    si: "දන්ත එක්ස්-රේ පරීක්ෂාව", // needs human review
    ta: "பல் எக்ஸ்-ரே பரிசோதனை", // needs human review
  },
  CON: {
    code: "CON",
    en: "Clinical Consultation",
    si: "වෛද්‍ය උපදේශනය", // needs human review
    ta: "மருத்துவ ஆலோசனை", // needs human review
  },
  PFM: {
    code: "PFM",
    en: "Porcelain-Fused-to-Metal Crown",
    si: "PFM දන්ත කිරීටය", // needs human review
    ta: "PFM பல் கிரீடம்", // needs human review
  },
  SEXT: {
    code: "SEXT",
    en: "Surgical Extraction (Impacted)",
    si: "ශල්‍ය දත් ගැලවීම", // needs human review
    ta: "அறுவை சிகிச்சை பல் எடுத்தல்", // needs human review
  },
  TMP: {
    code: "TMP",
    en: "Temporary Crown / Dressing",
    si: "තාවකාලික කිරීටය", // needs human review
    ta: "தற்காலிக கிரீடம்", // needs human review
  },
  GIC: {
    code: "GIC",
    en: "GIC Restoration (Temporary/Base)",
    si: "GIC දත් පිරවුම", // needs human review
    ta: "GIC பல் நிரப்புதல்", // needs human review
  },
  FLR: {
    code: "FLR",
    en: "Fluoride Varnish Application",
    si: "ෆ්ලෝරයිඩ් ආලේපනය", // needs human review
    ta: "ஃப்ளூரைடு பூச்சு", // needs human review
  },
  WHT: {
    code: "WHT",
    en: "In-Clinic Teeth Whitening",
    si: "දත් සුදු කිරීමේ ප්‍රතිකාරය", // needs human review
    ta: "பல் வெண்மையாக்கும் சிகிச்சை", // needs human review
  },
  DEN: {
    code: "DEN",
    en: "Single-Arch Acrylic Denture",
    si: "ඇක්‍රිලික් කෘතිම දත් පෙළ", // needs human review
    ta: "செயற்கை பல் வரிசை (Acrylic)", // needs human review
  },
};

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: "English",
  si: "සිංහල + EN", // needs human review
  ta: "தமிழ் + EN", // needs human review
};

export const LANGUAGE_SHORT_BADGE: Record<LanguageCode, string> = {
  en: "EN",
  si: "EN/SI",
  ta: "EN/TA",
};

export const VISIT_STAGE_LABELS: Record<
  LanguageCode,
  Record<VisitStage, string>
> = {
  en: {
    1: "Visit 1: Today",
    2: "Visit 2: Next Week",
    3: "Visit 3: Final",
  },
  si: {
    // needs human review
    1: "පළමු පැමිණීම: අද (Visit 1: Today)",
    2: "දෙවන පැමිණීම: ලබන සතියේ (Visit 2: Next Week)",
    3: "තෙවන පැමිණීම: අවසන් ප්‍රතිකාරය (Visit 3: Final)",
  },
  ta: {
    // needs human review
    1: "வருகை 1: இன்று (Visit 1: Today)",
    2: "வருகை 2: அடுத்த வாரம் (Visit 2: Next Week)",
    3: "வருகை 3: இறுதி சிகிச்சை (Visit 3: Final)",
  },
};

export const STATUS_LABELS: Record<FollowUpStatus, string> = {
  advised: "Advised",
  scheduled: "Scheduled",
  completed: "Completed",
};

export interface UiHeadings {
  followUpTitle: string;
  followUpSubtitle: string;
  handoutTitle: string;
  visitRoadmap: string;
  aftercareTitle: string;
  reminderTitle: string;
  pdpaNotice: string;
  sendReminder: string;
  openWhatsApp: string;
}

export const UI_COPY: Record<LanguageCode, UiHeadings> = {
  en: {
    followUpTitle: "Follow-Up & Retention Tracker",
    followUpSubtitle:
      "Track multi-visit patients from Advised to Completed and send trilingual WhatsApp reminders.",
    handoutTitle: "Your Dental Treatment Plan",
    visitRoadmap: "Visit-by-Visit LKR Roadmap",
    aftercareTitle: "Aftercare Checklist",
    reminderTitle: "Follow-Up Appointment Reminder",
    pdpaNotice:
      "Sent only with patient consent via click-to-WhatsApp (no external ads or third-party sharing).",
    sendReminder: "Send Reminder",
    openWhatsApp: "Open in WhatsApp",
  },
  si: {
    // needs human review
    followUpTitle: "පසු විපරම් ලැයිස්තුව (Follow-Up Tracker)",
    followUpSubtitle:
      "බහු-වාර ප්‍රතිකාර රෝගීන් නිරීක්ෂණය කර WhatsApp සිහිකැඳවීම් යවන්න.",
    handoutTitle: "ඔබේ දන්ත ප්‍රතිකාර සැලැස්ම (Treatment Plan)",
    visitRoadmap: "පැමිණීම් අනුව ගාස්තු සැලැස්ම (Visit LKR Roadmap)",
    aftercareTitle: "ප්‍රතිකාරයෙන් පසු සැලකිල්ල (Aftercare)",
    reminderTitle: "දන්ත ප්‍රතිකාර සිහිකැඳවීම (Reminder)",
    pdpaNotice:
      "රෝගියාගේ කැමැත්ත ඇතිව WhatsApp හරහා පමණක් යවනු ලැබේ (Patient consent required).",
    sendReminder: "සිහිකැඳවීම යවන්න (Send Reminder)",
    openWhatsApp: "WhatsApp විවෘත කරන්න",
  },
  ta: {
    // needs human review
    followUpTitle: "தொடர் சிகிச்சை கண்காணிப்பு (Follow-Up Tracker)",
    followUpSubtitle:
      "பல வருகை நோயாளர்களை கண்காணித்து WhatsApp நினைவூட்டல்களை அனுப்பவும்.",
    handoutTitle: "உங்கள் பல் சிகிச்சை திட்டம் (Treatment Plan)",
    visitRoadmap: "வருகை வாரியான கட்டண விவரம் (Visit LKR Roadmap)",
    aftercareTitle: "சிகிச்சைக்குப் பிந்தைய பராமரிப்பு (Aftercare)",
    reminderTitle: "தொடர் சிகிச்சை நினைவூட்டல் (Reminder)",
    pdpaNotice:
      "நோயாளர் சம்மதத்துடன் WhatsApp வழியாக மட்டுமே அனுப்பப்படும் (Patient consent required).",
    sendReminder: "நினைவூட்டல் அனுப்பவும் (Send Reminder)",
    openWhatsApp: "WhatsApp திறக்கவும்",
  },
};

export const AFTERCARE_CHECKLIST: Record<LanguageCode, string[]> = {
  en: [
    "Avoid chewing on the treated side for 2 hours after your visit.",
    "Skip very hot, cold, or hard foods today if your tooth feels sensitive.",
    "Brush gently around the area and rinse with warm salt water if advised.",
    "Complete all planned visits so temporary fillings or RCT teeth are fully protected.",
  ],
  si: [
    // needs human review
    "ප්‍රතිකාර කළ පැත්තෙන් පැය 2ක් යනතුරු ආහාර සැපීමෙන් වළකින්න. (Avoid chewing for 2 hours.)",
    "දත සංවේදී නම් අද දින ඉතා උණුසුම්, සීතල හෝ තද ආහාර ගැනීමෙන් වළකින්න.",
    "උපදෙස් ලැබුණු පරිදි මෘදුව දත් මැද උණුසුම් ලුණු වතුරෙන් කට සෝදන්න.",
    "තාවකාලික පිරවුම් සහ RCT දත් සම්පූර්ණයෙන් ආරක්ෂා කරගැනීමට සියලු පැමිණීම් සම්පූර්ණ කරන්න.",
  ],
  ta: [
    // needs human review
    "சிகிச்சை செய்த பக்கத்தில் 2 மணி நேரம் உணவு மெல்லுவதைத் தவிர்க்கவும். (Avoid chewing for 2 hours.)",
    "பல் உணர்திறன் இருந்தால் இன்று மிகவும் சூடான, குளிர்ந்த அல்லது கடினமான உணவுகளைத் தவிர்க்கவும்.",
    "மருத்துவர் அறிவுறுத்தியபடி மென்மையாக பல் துலக்கி வெதுவெதுப்பான உப்பு நீரில் வாய் கொப்பளிக்கவும்.",
    "தற்காலிக நிரப்புதல் மற்றும் RCT பல்லை பாதுகாக்க அனைத்து வருகைகளையும் முடிக்கவும்.",
  ],
};

/** Return localized procedure label (bilingual for si/ta so clinical English stays visible). */
export function getProcedureLabel(code: string, lang: LanguageCode): string {
  const upper = code.trim().toUpperCase();
  const entry = PROCEDURES_I18N[upper];
  if (!entry) return upper;
  if (lang === "en") return `${entry.code} — ${entry.en}`;
  return `${entry.code} — ${entry[lang]} / ${entry.en}`;
}

export function formatLkr(amount: number): string {
  return `LKR ${Math.round(amount).toLocaleString("en-LK")}`;
}

/**
 * Normalize a Sri Lankan phone number for wa.me links.
 * Converts local "07XXXXXXXX" to "947XXXXXXXX" and strips spaces, hyphens, and leading "+".
 * Returns null when no usable digits are present.
 */
export function normalizeSriLankanPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  if (digits.startsWith("0094")) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("07") && digits.length === 10) {
    digits = `94${digits.slice(1)}`;
  } else if (digits.startsWith("7") && digits.length === 9) {
    digits = `94${digits}`;
  }

  return digits.length >= 10 ? digits : null;
}

export interface ReminderMessageParams {
  patientName: string;
  nextVisitLabel: string;
  procedureSummary?: string;
  remainingLkr?: number;
  clinicName?: string;
}

/** Build a polite trilingual WhatsApp follow-up reminder message. */
export function buildReminderMessage(
  lang: LanguageCode,
  params: ReminderMessageParams
): string {
  const clinic = params.clinicName ?? "Perera Dental Care";
  const remainingLine =
    typeof params.remainingLkr === "number" && params.remainingLkr > 0
      ? formatLkr(params.remainingLkr)
      : null;

  if (lang === "si") {
    // needs human review
    return [
      `ආයුබෝවන් ${params.patientName},`,
      `${clinic} වෙතින් මතක් කිරීමක්:`,
      `ඔබගේ ඊළඟ දන්ත ප්‍රතිකාර වාරය (${params.nextVisitLabel}) තවමත් සම්පූර්ණ වී නැත.`,
      params.procedureSummary ? `ප්‍රතිකාරය: ${params.procedureSummary}` : null,
      remainingLine ? `ඉතිරි ඇස්තමේන්තුගත ගාස්තුව: ${remainingLine}` : null,
      "",
      `Hello ${params.patientName}, this is a gentle reminder from ${clinic} for your next visit: ${params.nextVisitLabel}.`,
      "Reply here to confirm a convenient time. Thank you!",
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (lang === "ta") {
    // needs human review
    return [
      `வணக்கம் ${params.patientName},`,
      `${clinic} இலிருந்து ஒரு அன்பான நினைவூட்டல்:`,
      `உங்கள் அடுத்த பல் சிகிச்சை வருகை (${params.nextVisitLabel}) இன்னும் நிலுவையில் உள்ளது.`,
      params.procedureSummary ? `சிகிச்சை: ${params.procedureSummary}` : null,
      remainingLine ? `மீதமுள்ள மதிப்பிடப்பட்ட கட்டணம்: ${remainingLine}` : null,
      "",
      `Hello ${params.patientName}, this is a gentle reminder from ${clinic} for your next visit: ${params.nextVisitLabel}.`,
      "Reply here to confirm a convenient time. Thank you!",
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `Hello ${params.patientName},`,
    `This is a gentle reminder from ${clinic} about your upcoming dental visit:`,
    `• Next step: ${params.nextVisitLabel}`,
    params.procedureSummary ? `• Summary: ${params.procedureSummary}` : null,
    remainingLine ? `• Estimated remaining balance: ${remainingLine}` : null,
    "",
    "Reply to this message to confirm a convenient appointment time. Thank you!",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildWhatsAppUrl(
  rawPhone: string | null | undefined,
  message: string
): string | null {
  const normalized = normalizeSriLankanPhone(rawPhone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
