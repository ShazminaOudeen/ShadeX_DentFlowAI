import type { FeeScheduleItem, LanguageCode, VisitStage } from "@/lib/types";

export interface LanguageOption {
  code: LanguageCode;
  pillLabel: string;
  mobilePillLabel: string;
  shortBadge: string;
  mobileBadge: string;
  pdfMetaLabel: string;
  checklistSubtitle: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  {
    code: "en",
    pillLabel: "English",
    mobilePillLabel: "English",
    shortBadge: "EN",
    mobileBadge: "EN",
    pdfMetaLabel: "English",
    checklistSubtitle: "English",
  },
  {
    code: "si",
    pillLabel: "සිංහල + English",
    mobilePillLabel: "සිංහල+EN",
    shortBadge: "SI + EN",
    mobileBadge: "SI+EN",
    pdfMetaLabel: "Bilingual (Sinhala + English)",
    checklistSubtitle: "සිංහල + English",
  },
  {
    code: "ta",
    pillLabel: "தமிழ் + English",
    mobilePillLabel: "தமிழ்+EN",
    shortBadge: "TA + EN",
    mobileBadge: "TA+EN",
    pdfMetaLabel: "Bilingual (Tamil + English)",
    checklistSubtitle: "தமிழ் + English",
  },
] as const;

export function getLanguageOption(lang: LanguageCode): LanguageOption {
  return (
    LANGUAGE_OPTIONS.find((item) => item.code === lang) ?? LANGUAGE_OPTIONS[0]
  );
}

export interface ProcedureTranslation {
  code: string;
  name_en: string;
  name_si: string;
  name_ta: string;
  explain_en: string;
  explain_si: string;
  explain_ta: string;
  category: "priority" | "restorative" | "preventive";
}

export const PROCEDURE_DICTIONARY: Record<string, ProcedureTranslation> = {
  CAR: {
    code: "CAR",
    name_en: "Caries Assessment & Dressing",
    name_si: "දත් ක්ෂය පරීක්ෂාව සහ ආලේපනය",
    name_ta: "பல் சிதைவு பரிசோதனை மற்றும் மருந்து இடுதல்",
    explain_en: "Decay cleaning and protective medicated dressing",
    explain_si: "දත් දිරාපත්වීම පිරිසිදු කර ආරක්ෂිත ආලේපනයක් යෙදීම",
    explain_ta: "பல் சொத்தையை சுத்தம் செய்து பாதுகாப்பு மருந்து இடுதல்",
    category: "restorative",
  },
  RCT: {
    code: "RCT",
    name_en: "Root Canal Therapy",
    name_si: "මූල නාල ප්‍රතිකාරය (RCT)",
    name_ta: "வேர் கால்வாய் சிகிச்சை (RCT)",
    explain_en: "Nerve canal cleaning to relieve pain and save the tooth",
    explain_si: "වේදනාව සමනය කර දත බේරා ගැනීමට ස්නායු නාල පිරිසිදු කිරීම",
    explain_ta: "வலியை நீக்கி பல்லை காப்பாற்ற நரம்பு கால்வாய் சுத்தம் செய்தல்",
    category: "priority",
  },
  CBU: {
    code: "CBU",
    name_en: "Core Build-Up (Post-RCT)",
    name_si: "දත් මූල ශක්තිමත් කිරීම (Core Build-Up)",
    name_ta: "பல் மைய கட்டமைப்பு (Core Build-Up)",
    explain_en: "Internal foundation filling to strengthen the root-treated tooth",
    explain_si: "මූල නාල ප්‍රතිකාරයෙන් පසු කිරීටය සඳහා දත ඇතුළතින් ශක්තිමත් කිරීම",
    explain_ta: "வேர் சிகிச்சைக்குப் பின் கிரீடம் பொருத்த பல்லை வலுப்படுத்துதல்",
    category: "priority",
  },
  CRN: {
    code: "CRN",
    name_en: "Zirconia Crown",
    name_si: "සර්කෝනියා කිරීටය (Crown)",
    name_ta: "சிர்கோனியா கிரீடம் (Crown)",
    explain_en: "Full-strength tooth-coloured protective cap over treated tooth",
    explain_si: "ප්‍රතිකාර කළ දත ආරක්ෂා කරන ශක්තිමත් සර්කෝනියා කවරය",
    explain_ta: "சிகிச்சை அளித்த பல்லை பாதுகாக்கும் உறுதியான சிர்கோனியா கவசம்",
    category: "priority",
  },
  SCL: {
    code: "SCL",
    name_en: "Scaling & Polishing",
    name_si: "දත් පිරිසිදු කිරීම සහ ඔප දැමීම",
    name_ta: "பல் சுத்தம் மற்றும் மெருகூட்டல்",
    explain_en: "Ultrasonic tartar removal and gumline polishing",
    explain_si: "දත් මැලියම් ඉවත් කර විදුරුමස ආශ්‍රිතව පිරිසිදු කිරීම",
    explain_ta: "பற்காரையை அகற்றி ஈறுகளை சுத்தம் செய்து மெருகூட்டுதல்",
    category: "preventive",
  },
  FIL: {
    code: "FIL",
    name_en: "Composite Filling",
    name_si: "කොම්පොසිට් දත් පිරවුම",
    name_ta: "காம்போசிட் பல் நிரப்புதல்",
    explain_en: "Natural tooth-coloured resin cavity restoration",
    explain_si: "දතේ පැහැයට ගැලපෙන ස්ථිර දත් පිරවුම",
    explain_ta: "பல்லின் நிறத்திலான நிரந்தர பல் நிரப்புதல்",
    category: "restorative",
  },
  EXT: {
    code: "EXT",
    name_en: "Simple Extraction",
    name_si: "සාමාන්‍ය දත් ගැලවීම",
    name_ta: "எளிய பல் எடுத்தல்",
    explain_en: "Safe removal of non-restorable tooth under local anaesthesia",
    explain_si: "හිරිවැට්ටවීම යටතේ ආරක්ෂිතව දත ඉවත් කිරීම",
    explain_ta: "மரத்துப்போகச் செய்து பாதுகாப்பாக பல்லை அகற்றுதல்",
    category: "restorative",
  },
  XRAY: {
    code: "XRAY",
    name_en: "Intraoral Periapical X-Ray",
    name_si: "දන්ත එක්ස්-රේ පරීක්ෂාව",
    name_ta: "பல் எக்ஸ்-ரே பரிசோதனை",
    explain_en: "Digital root & bone radiograph",
    explain_si: "දත් මුල් සහ අස්ථි පරීක්ෂා කරන එක්ස්-රේ ඡායාරූපය",
    explain_ta: "பல் வேர் மற்றும் எலும்பு டிஜிட்டல் எக்ஸ்-ரே",
    category: "preventive",
  },
  CON: {
    code: "CON",
    name_en: "Clinical Consultation",
    name_si: "වෛද්‍ය උපදේශනය",
    name_ta: "மருத்துவ ஆலோசனை",
    explain_en: "Comprehensive oral examination and treatment planning",
    explain_si: "මුඛ පරීක්ෂාව සහ ප්‍රතිකාර සැලසුම් කිරීම",
    explain_ta: "வாய் பரிசோதனை மற்றும் சிகிச்சை திட்டமிடல்",
    category: "preventive",
  },
  PFM: {
    code: "PFM",
    name_en: "Porcelain-Fused-to-Metal Crown",
    name_si: "PFM දන්ත කිරීටය",
    name_ta: "PFM பல் கிரீடம்",
    explain_en: "Porcelain-coated metal protective crown",
    explain_si: "පෝසිලේන් ආලේපිත ලෝහ දන්ත කිරීටය",
    explain_ta: "பீங்கான் பூசப்பட்ட உலோக பல் கிரீடம்",
    category: "priority",
  },
  SEXT: {
    code: "SEXT",
    name_en: "Surgical Extraction (Impacted)",
    name_si: "ශල්‍ය දත් ගැලවීම",
    name_ta: "அறுவை சிகிச்சை பல் எடுத்தல்",
    explain_en: "Minor oral surgery to remove impacted tooth",
    explain_si: "සිරවී ඇති දතක් සුළු ශල්‍යකර්මයකින් ඉවත් කිරීම",
    explain_ta: "சிக்கிய பல்லை சிறிய அறுவை சிகிச்சை மூலம் அகற்றுதல்",
    category: "priority",
  },
  TMP: {
    code: "TMP",
    name_en: "Temporary Crown / Dressing",
    name_si: "තාවකාලික කිරීටය",
    name_ta: "தற்காலிக கிரீடம்",
    explain_en: "Interim protective cap between visits",
    explain_si: "ඊළඟ වතාව තෙක් දත ආරක්ෂා කරන තාවකාලික කවරය",
    explain_ta: "அடுத்த வருகை வரை பல்லை பாதுகாக்கும் தற்காலிக கவசம்",
    category: "restorative",
  },
  GIC: {
    code: "GIC",
    name_en: "GIC Restoration (Temporary/Base)",
    name_si: "GIC දත් පිරවුම",
    name_ta: "GIC பல் நிரப்புதல்",
    explain_en: "Fluoride-releasing protective base filling",
    explain_si: "ෆ්ලෝරයිඩ් මුදාහරින ආරක්ෂිත දත් පිරවුම",
    explain_ta: "ஃப்ளூரைடு வெளியிடும் பாதுகாப்பு பல் நிரப்புதல்",
    category: "restorative",
  },
  FLR: {
    code: "FLR",
    name_en: "Fluoride Varnish Application",
    name_si: "ෆ්ලෝරයිඩ් ආලේපනය",
    name_ta: "ஃப்ளூரைடு பூச்சு",
    explain_en: "Enamel-strengthening fluoride coat",
    explain_si: "දත් එනැමලය ශක්තිමත් කරන ෆ්ලෝරයිඩ් ආලේපනය",
    explain_ta: "பல் எனாமலை வலுப்படுத்தும் ஃப்ளூரைடு பூச்சு",
    category: "preventive",
  },
  WHT: {
    code: "WHT",
    name_en: "In-Clinic Teeth Whitening",
    name_si: "දත් සුදු කිරීමේ ප්‍රතිකාරය",
    name_ta: "பல் வெண்மையாக்கும் சிகிச்சை",
    explain_en: "Chairside professional shade brightening",
    explain_si: "සායනය තුළ සිදුකරන දත් පැහැපත් කිරීමේ ප්‍රතිකාරය",
    explain_ta: "கிளினிக்கில் செய்யப்படும் பல் வெண்மையாக்கும் சிகிச்சை",
    category: "preventive",
  },
  DEN: {
    code: "DEN",
    name_en: "Single-Arch Acrylic Denture",
    name_si: "ඇක්‍රිලික් කෘතිම දත් පෙළ",
    name_ta: "செயற்கை பல் வரிசை (Acrylic)",
    explain_en: "Removable custom acrylic tooth replacement",
    explain_si: "ඉවත් කළ හැකි කෘතිම දත් පෙළ",
    explain_ta: "கழற்றி அணியக்கூடிய செயற்கை பல் வரிசை",
    category: "restorative",
  },
};

const CONDITION_TRANSLATIONS: Record<
  string,
  { en: string; si: string; ta: string }
> = {
  "deep caries": {
    en: "Deep decay reaching the nerve",
    si: "ස්නායුව දක්වා ගිය ගැඹුරු දත් දිරාපත්වීම",
    ta: "நரம்பு வரை சென்ற ஆழமான பல் சொத்தை",
  },
  "post-rct reinforcement": {
    en: "Internal core reinforcement after root canal",
    si: "මූල නාල ප්‍රතිකාරයෙන් පසු දත ඇතුළතින් ශක්තිමත් කිරීම",
    ta: "வேர் சிகிச்சைக்குப் பின் பல்லின் உட்பகுதியை வலுப்படுத்துதல்",
  },
  "post-rct crown": {
    en: "Full protective crown coverage",
    si: "ප්‍රතිකාර කළ දත සඳහා පූර්ණ ආරක්ෂිත කිරීටය",
    ta: "சிகிச்சை பெற்ற பல்லிற்கான முழு பாதுகாப்பு கிரீடம்",
  },
  "mild calculus": {
    en: "Tartar buildup along the gumline",
    si: "විදුරුමස ආශ්‍රිතව දත් මැලියම් තැන්පත්වීම",
    ta: "ஈறு ஓரத்தில் பற்காரை படிதல்",
  },
  "moderate caries": {
    en: "Surface cavity requiring tooth-coloured filling",
    si: "දත් පැහැති පිරවුමක් අවශ්‍ය මතුපිට කුහරය",
    ta: "பல் நிற நிரப்புதல் தேவைப்படும் மேற்பரப்பு சொத்தை",
  },
};

export function resolveProcedureLabel(
  code: string,
  feeMap?: ReadonlyMap<string, FeeScheduleItem>
): ProcedureTranslation {
  const upper = code.trim().toUpperCase();
  const dict = PROCEDURE_DICTIONARY[upper];
  const liveFee = feeMap?.get(upper);

  if (dict && liveFee) {
    return {
      ...dict,
      name_en: liveFee.name_en || dict.name_en,
      name_si: liveFee.name_si || dict.name_si,
      name_ta: liveFee.name_ta || dict.name_ta,
    };
  }
  if (dict) return dict;
  if (liveFee) {
    return {
      code: upper,
      name_en: liveFee.name_en,
      name_si: liveFee.name_si,
      name_ta: liveFee.name_ta,
      explain_en: liveFee.name_en,
      explain_si: liveFee.name_si,
      explain_ta: liveFee.name_ta,
      category: "restorative",
    };
  }
  return {
    code: upper,
    name_en: upper,
    name_si: upper,
    name_ta: upper,
    explain_en: "Scheduled clinical dental procedure",
    explain_si: "නියමිත දන්ත වෛද්‍ය ප්‍රතිකාරය",
    explain_ta: "திட்டமிடப்பட்ட பல் மருத்துவ சிகிச்சை",
    category: "restorative",
  };
}

export function translateCondition(
  condition: string
): { en: string; si: string; ta: string } {
  const normalized = condition.trim().toLowerCase();
  return (
    CONDITION_TRANSLATIONS[normalized] ?? {
      en: condition,
      si: condition,
      ta: condition,
    }
  );
}

export function getFdiToothDescriptor(toothFdi: number): {
  shortCode: string;
  archNameEn: string;
  archNameSi: string;
  archNameTa: string;
} {
  const quadrant = Math.floor(toothFdi / 10);
  const pos = toothFdi % 10;

  const qPrefix: Record<number, { code: string; en: string; si: string; ta: string }> = {
    1: { code: "UR", en: "Upper Right", si: "දකුණු ඉහළ", ta: "மேல் வலது" },
    2: { code: "UL", en: "Upper Left", si: "වම් ඉහළ", ta: "மேல் இடது" },
    3: { code: "LL", en: "Lower Left", si: "වම් පහළ", ta: "கீழ் இடது" },
    4: { code: "LR", en: "Lower Right", si: "දකුණු පහළ", ta: "கீழ் வலது" },
  };

  const toothType =
    pos <= 2
      ? { en: "Incisor", si: "ඉදිරිපස දත", ta: "முன் பல்" }
      : pos === 3
        ? { en: "Canine", si: "රදනක දත", ta: "கோரைப் பல்" }
        : pos <= 5
          ? { en: "Premolar", si: "චාර්වක දත", ta: "முன்கடைவாய் பல்" }
          : { en: "Molar", si: "විශාල හකු දත", ta: "கடைவாய் பல்" };

  const q = qPrefix[quadrant] ?? {
    code: "FDI",
    en: "Tooth",
    si: "දත",
    ta: "பல்",
  };

  return {
    shortCode: `${q.code}${pos}`,
    archNameEn: `${q.en} ${toothType.en}`,
    archNameSi: `${q.si} ${toothType.si}`,
    archNameTa: `${q.ta} ${toothType.ta}`,
  };
}

export interface AftercareItemCopy {
  id: "chewing" | "pain_relief" | "brushing" | "next_visit";
  icon: "utensils" | "pill" | "sparkles" | "calendar";
  en: string;
  si: string;
  ta: string;
}

export function buildAftercareChecklist(
  nextVisitDateLabel: string | null,
  hasMultiVisit: boolean,
  nextVisitStage: 2 | 3 = 2
): AftercareItemCopy[] {
  const visitEn =
    nextVisitStage === 3 ? "Visit 3 follow-up treatment" : "Visit 2 follow-up treatment";
  const visitSi = nextVisitStage === 3 ? "තෙවන වතාවේ ප්‍රතිකාර" : "දෙවන වතාවේ ප්‍රතිකාර";
  const visitTa = nextVisitStage === 3 ? "மூன்றாம் வருகை சிகிச்சைக்காக" : "இரண்டாம் வருகை சிகிச்சைக்காக";

  const visitLine: AftercareItemCopy =
    hasMultiVisit && nextVisitDateLabel
      ? {
          id: "next_visit",
          icon: "calendar",
          en: `Return ${nextVisitDateLabel} for ${visitEn}`,
          si: `${visitSi} සඳහා ${nextVisitDateLabel} දින නැවත පැමිණෙන්න`,
          ta: `${visitTa} ${nextVisitDateLabel} அன்று மீண்டும் வரவும்`,
        }
      : {
          id: "next_visit",
          icon: "calendar",
          en: "Schedule a routine 6-month dental check-up & cleaning",
          si: "මාස 6කට වරක් සාමාන්‍ය දන්ත පරීක්ෂාව සඳහා පැමිණෙන්න",
          ta: "6 மாதங்களுக்கு ஒருமுறை வழக்கமான பல் பரிசோதனைக்கு வரவும்",
        };

  return [
    {
      id: "chewing",
      icon: "utensils",
      en: "Avoid chewing on treated side for 2 hrs",
      si: "පැය 2ක් ප්‍රතිකාර කළ පැත්තෙන් හපන්න එපා",
      ta: "சிகிச்சை அளித்த பக்கத்தில் 2 மணி நேரம் மெல்ல வேண்டாம்",
    },
    {
      id: "pain_relief",
      icon: "pill",
      en: "Take prescribed pain relief after meals",
      si: "ආහාරයෙන් පසු නියම කළ වේදනා නාශක ගන්න",
      ta: "உணவுக்குப் பிறகு பரிந்துரைத்த வலி நிவாரணி எடுக்கவும்",
    },
    {
      id: "brushing",
      icon: "sparkles",
      en: "Brush gently around treated tooth & dressing",
      si: "ප්‍රතිකාර කළ දත සහ තාවකාලික පුරවනය අවට හෙමින් දත් මදින්න",
      ta: "சிகிச்சை அளித்த பல்லின் சுற்றி மெதுவாக பல் துலக்கவும்",
    },
    visitLine,
  ];
}

export interface HandoutUiStrings {
  clinicName: string;
  clinicLocation: string;
  clinicBannerUpper: string;
  dentistName: string;
  dentistReg: string;
  clinicTel: string;
  pageTitle: string;
  reportFrameLabel: string;
  patientLabel: string;
  dateLabel: string;
  chartTitle: string;
  findingsUnit: (count: number) => string;
  roadmapTitle: (visitCount: number) => string;
  mobileRoadmapTitle: string;
  visitsCountLabel: (count: number) => string;
  mobileVisitsBadge: (count: number) => string;
  visitStagePrefix: (stage: VisitStage, followUpDate: string) => {
    primary: string;
    secondary: string | null;
  };
  totalPlanLabel: string;
  totalPlanSubLabel: string | null;
  adjustmentLabel: string;
  aftercareTitle: string;
  qrScanCaptionLine1: string;
  qrScanCaptionLine2: string;
  handoffEyebrow: string;
  handoffTitle: string;
  handoffDescription: string;
  patientWhatsappLabel: string;
  verifiedBadge: string;
  noPhoneBadge: string;
  noPhoneFallbackText: string;
  reminderTitle: string;
  reminderDescription: (reminderDate: string) => string;
  pdpaConsentExactEn: string;
  pdpaConsentLocalized: string | null;
  pdpaHelperHint: string;
  sendViaWhatsappBtn: string;
  generatingPdfBtn: string;
  printDownloadPdfBtn: string;
  finishReturnQueueBtn: string;
  readOnlyLockedBadge: string;
  offlineFallbackNotice: string;
  categoryLabels: Record<"priority" | "restorative" | "preventive", string>;
  toothNumberPrefix: (fdi: number) => string;
  mobileGreetingBanner: (patientName: string) => string;
  mobilePriorityBadge: (fdi: number) => string;
  mobilePlanSuffix: string;
  whatsappOverlaySendBtn: string;
  whatsappOverlayTextPreviewLabel: string;
  whatsappOverlayCloseAria: string;
  pdfModalTitle: string;
  pdfModalSubtitle: string;
  pdfModalPrintBtn: string;
  pdfModalDoneBtn: string;
}

export const HANDOUT_UI_STRINGS: Record<LanguageCode, HandoutUiStrings> = {
  en: {
    clinicName: "Perera Dental Care",
    clinicLocation: "Nugegoda",
    clinicBannerUpper: "PERERA DENTAL CARE - NUGEGODA",
    dentistName: "Dr. N. Perera",
    dentistReg: "(BDS, SLMC Reg. 3412)",
    clinicTel: "Clinic Tel: +94 11 285 4410",
    pageTitle: "Patient Visual Handout",
    reportFrameLabel: "CHAIRSIDE WEB REPORT & PRINTABLE PDF",
    patientLabel: "Patient",
    dateLabel: "Date",
    chartTitle: "32-TOOTH FDI CHART",
    findingsUnit: (count) => `${count} ${count === 1 ? "Finding" : "Findings"}`,
    roadmapTitle: (visitCount) => `${visitCount}-Visit LKR Cost Roadmap`,
    mobileRoadmapTitle: "LKR Cost Roadmap",
    visitsCountLabel: (count) => `${count} ${count === 1 ? "Visit" : "Visits"}`,
    mobileVisitsBadge: (count) => `${count} ${count === 1 ? "VISIT" : "VISITS"}`,
    visitStagePrefix: (stage, followUpDate) => {
      if (stage === 1) return { primary: "Visit 1 (Today)", secondary: null };
      if (stage === 2)
        return { primary: `Visit 2 (${followUpDate})`, secondary: null };
      return { primary: "Visit 3 (Final)", secondary: null };
    },
    totalPlanLabel: "Total Estimated Plan",
    totalPlanSubLabel: null,
    adjustmentLabel: "Clinic Adjustment",
    aftercareTitle: "Aftercare Checklist",
    qrScanCaptionLine1: "Scan to open mobile",
    qrScanCaptionLine2: "WhatsApp plan & next visit",
    handoffEyebrow: "CHAIRSIDE HANDOFF",
    handoffTitle: "Share & Complete Visit",
    handoffDescription:
      "Send the visual report directly to the patient's WhatsApp or print a copy at reception.",
    patientWhatsappLabel: "PATIENT WHATSAPP",
    verifiedBadge: "Verified",
    noPhoneBadge: "Optional",
    noPhoneFallbackText: "Select recipient in WhatsApp",
    reminderTitle: "Automated WhatsApp Reminders",
    reminderDescription: (reminderDate) =>
      `Send Visit 2 reminder on ${reminderDate} (24 hrs prior)`,
    pdpaConsentExactEn:
      "Patient consents to receiving this treatment & cost summary on WhatsApp (no external ads/third-party sharing).",
    pdpaConsentLocalized: null,
    pdpaHelperHint: "Tick PDPA patient consent above to enable WhatsApp sharing.",
    sendViaWhatsappBtn: "Send via WhatsApp",
    generatingPdfBtn: "Generating A4 PDF...",
    printDownloadPdfBtn: "Print / Download PDF",
    finishReturnQueueBtn: "Finish & Return to Queue",
    readOnlyLockedBadge: "Locked Read-Only Patient Pass",
    offlineFallbackNotice:
      "Offline demo mode — showing verified clinic seed snapshot.",
    categoryLabels: {
      priority: "Priority",
      restorative: "Restorative",
      preventive: "Preventive",
    },
    toothNumberPrefix: (fdi) => `Tooth ${fdi}`,
    mobileGreetingBanner: (patientName) =>
      `${patientName} — Your Dental Treatment Plan`,
    mobilePriorityBadge: (fdi) => `PRIORITY TOOTH ${fdi}`,
    mobilePlanSuffix: "Dental Plan",
    whatsappOverlaySendBtn: "Open WhatsApp & Send Summary",
    whatsappOverlayTextPreviewLabel: "Formatted wa.me Message Preview",
    whatsappOverlayCloseAria: "Close WhatsApp mobile preview",
    pdfModalTitle: "PDF Report Saved Successfully",
    pdfModalSubtitle: "Ready for reception printing or chairside handoff.",
    pdfModalPrintBtn: "Print Copy",
    pdfModalDoneBtn: "Done",
  },
  si: {
    clinicName: "Perera Dental Care",
    clinicLocation: "Nugegoda",
    clinicBannerUpper: "PERERA DENTAL CARE - NUGEGODA",
    dentistName: "Dr. N. Perera",
    dentistReg: "(BDS, SLMC Reg. 3412)",
    clinicTel: "Clinic Tel: +94 11 285 4410",
    pageTitle: "Patient Visual Handout",
    reportFrameLabel: "CHAIRSIDE WEB REPORT & PRINTABLE PDF",
    patientLabel: "Patient",
    dateLabel: "Date",
    chartTitle: "32-TOOTH FDI CHART",
    findingsUnit: (count) => `${count} ${count === 1 ? "Finding" : "Findings"}`,
    roadmapTitle: (visitCount) => `${visitCount}-Visit LKR Cost Roadmap`,
    mobileRoadmapTitle: "LKR Cost Roadmap",
    visitsCountLabel: (count) => `${count} ${count === 1 ? "Visit" : "Visits"}`,
    mobileVisitsBadge: (count) => `${count} ${count === 1 ? "VISIT" : "VISITS"}`,
    visitStagePrefix: (stage, followUpDate) => {
      if (stage === 1)
        return {
          primary: "Visit 1 (Today)",
          secondary: "පළමු වතාව (අද)",
        };
      if (stage === 2)
        return {
          primary: `Visit 2 (${followUpDate})`,
          secondary: "දෙවන වතාව (ඊළඟ සතිය)",
        };
      return {
        primary: "Visit 3 (Final)",
        secondary: "තෙවන වතාව (අවසාන)",
      };
    },
    totalPlanLabel: "Total Estimated Plan",
    totalPlanSubLabel: "මුළු ඇස්තමේන්තු වියදම",
    adjustmentLabel: "Clinic Adjustment / සායනික වට්ටම",
    aftercareTitle: "Aftercare Checklist",
    qrScanCaptionLine1: "Scan to open mobile",
    qrScanCaptionLine2: "WhatsApp plan & next visit",
    handoffEyebrow: "CHAIRSIDE HANDOFF",
    handoffTitle: "Share & Complete Visit",
    handoffDescription:
      "Send the visual report directly to the patient's WhatsApp or print a copy at reception.",
    patientWhatsappLabel: "PATIENT WHATSAPP",
    verifiedBadge: "Verified",
    noPhoneBadge: "Optional",
    noPhoneFallbackText: "Select recipient in WhatsApp",
    reminderTitle: "Automated WhatsApp Reminders",
    reminderDescription: (reminderDate) =>
      `Send Visit 2 reminder on ${reminderDate} (24 hrs prior)`,
    pdpaConsentExactEn:
      "Patient consents to receiving this treatment & cost summary on WhatsApp (no external ads/third-party sharing).",
    pdpaConsentLocalized:
      "මෙම ප්‍රතිකාර සහ වියදම් සාරාංශය WhatsApp මගින් ලබා ගැනීමට රෝගියා එකඟ වේ (බාහිර දැන්වීම් හෝ තෙවන පාර්ශව වෙත බෙදා නොගනී).",
    pdpaHelperHint:
      "WhatsApp මගින් යැවීමට ඉහත PDPA රෝගී අනුමැතිය ලකුණු කරන්න.",
    sendViaWhatsappBtn: "Send via WhatsApp",
    generatingPdfBtn: "Generating A4 PDF...",
    printDownloadPdfBtn: "Print / Download PDF",
    finishReturnQueueBtn: "Finish & Return to Queue",
    readOnlyLockedBadge: "Locked Read-Only Patient Pass",
    offlineFallbackNotice:
      "Offline demo mode — showing verified clinic seed snapshot.",
    categoryLabels: {
      priority: "Priority",
      restorative: "Restorative",
      preventive: "Preventive",
    },
    toothNumberPrefix: (fdi) => `දත් අංක ${fdi}`,
    mobileGreetingBanner: (patientName) =>
      `${patientName} — ඔබේ දන්ත ප්‍රතිකාර සැලැස්ම`,
    mobilePriorityBadge: (fdi) => `PRIORITY TOOTH ${fdi}`,
    mobilePlanSuffix: "Dental Plan",
    whatsappOverlaySendBtn: "Open WhatsApp & Send (සිංහල + EN)",
    whatsappOverlayTextPreviewLabel: "WhatsApp පණිවිඩ පෙරදසුන (wa.me)",
    whatsappOverlayCloseAria: "Close WhatsApp mobile preview",
    pdfModalTitle: "PDF Report Saved Successfully",
    pdfModalSubtitle: "Ready for reception printing or chairside handoff.",
    pdfModalPrintBtn: "Print Copy",
    pdfModalDoneBtn: "Done",
  },
  ta: {
    clinicName: "Perera Dental Care",
    clinicLocation: "Nugegoda",
    clinicBannerUpper: "PERERA DENTAL CARE - NUGEGODA",
    dentistName: "Dr. N. Perera",
    dentistReg: "(BDS, SLMC Reg. 3412)",
    clinicTel: "Clinic Tel: +94 11 285 4410",
    pageTitle: "Patient Visual Handout",
    reportFrameLabel: "CHAIRSIDE WEB REPORT & PRINTABLE PDF",
    patientLabel: "Patient",
    dateLabel: "Date",
    chartTitle: "32-TOOTH FDI CHART",
    findingsUnit: (count) => `${count} ${count === 1 ? "Finding" : "Findings"}`,
    roadmapTitle: (visitCount) => `${visitCount}-Visit LKR Cost Roadmap`,
    mobileRoadmapTitle: "LKR Cost Roadmap",
    visitsCountLabel: (count) => `${count} ${count === 1 ? "Visit" : "Visits"}`,
    mobileVisitsBadge: (count) => `${count} ${count === 1 ? "VISIT" : "VISITS"}`,
    visitStagePrefix: (stage, followUpDate) => {
      if (stage === 1)
        return {
          primary: "Visit 1 (Today)",
          secondary: "முதல் வருகை (இன்று)",
        };
      if (stage === 2)
        return {
          primary: `Visit 2 (${followUpDate})`,
          secondary: "இரண்டாம் வருகை (அடுத்த வாரம்)",
        };
      return {
        primary: "Visit 3 (Final)",
        secondary: "மூன்றாம் வருகை (இறுதி)",
      };
    },
    totalPlanLabel: "Total Estimated Plan",
    totalPlanSubLabel: "மொத்த மதிப்பிடப்பட்ட செலவு",
    adjustmentLabel: "Clinic Adjustment / கிளினிக் தள்ளுபடி",
    aftercareTitle: "Aftercare Checklist",
    qrScanCaptionLine1: "Scan to open mobile",
    qrScanCaptionLine2: "WhatsApp plan & next visit",
    handoffEyebrow: "CHAIRSIDE HANDOFF",
    handoffTitle: "Share & Complete Visit",
    handoffDescription:
      "Send the visual report directly to the patient's WhatsApp or print a copy at reception.",
    patientWhatsappLabel: "PATIENT WHATSAPP",
    verifiedBadge: "Verified",
    noPhoneBadge: "Optional",
    noPhoneFallbackText: "Select recipient in WhatsApp",
    reminderTitle: "Automated WhatsApp Reminders",
    reminderDescription: (reminderDate) =>
      `Send Visit 2 reminder on ${reminderDate} (24 hrs prior)`,
    pdpaConsentExactEn:
      "Patient consents to receiving this treatment & cost summary on WhatsApp (no external ads/third-party sharing).",
    pdpaConsentLocalized:
      "இந்த சிகிச்சை மற்றும் செலவு விவரத்தை WhatsApp மூலம் பெற நோயாளி சம்மதிக்கிறார் (விளம்பரம் அல்லது மூன்றாம் தரப்பு பகிர்வு இல்லை).",
    pdpaHelperHint:
      "WhatsApp மூலம் அனுப்ப மேலே உள்ள PDPA ஒப்புதலை தேர்வு செய்யவும்.",
    sendViaWhatsappBtn: "Send via WhatsApp",
    generatingPdfBtn: "Generating A4 PDF...",
    printDownloadPdfBtn: "Print / Download PDF",
    finishReturnQueueBtn: "Finish & Return to Queue",
    readOnlyLockedBadge: "Locked Read-Only Patient Pass",
    offlineFallbackNotice:
      "Offline demo mode — showing verified clinic seed snapshot.",
    categoryLabels: {
      priority: "Priority",
      restorative: "Restorative",
      preventive: "Preventive",
    },
    toothNumberPrefix: (fdi) => `பல் எண் ${fdi}`,
    mobileGreetingBanner: (patientName) =>
      `${patientName} — உங்கள் பல் சிகிச்சைத் திட்டம்`,
    mobilePriorityBadge: (fdi) => `PRIORITY TOOTH ${fdi}`,
    mobilePlanSuffix: "Dental Plan",
    whatsappOverlaySendBtn: "Open WhatsApp & Send (தமிழ் + EN)",
    whatsappOverlayTextPreviewLabel: "WhatsApp செய்தி முன்னோட்டம் (wa.me)",
    whatsappOverlayCloseAria: "Close WhatsApp mobile preview",
    pdfModalTitle: "PDF Report Saved Successfully",
    pdfModalSubtitle: "Ready for reception printing or chairside handoff.",
    pdfModalPrintBtn: "Print Copy",
    pdfModalDoneBtn: "Done",
  },
};
