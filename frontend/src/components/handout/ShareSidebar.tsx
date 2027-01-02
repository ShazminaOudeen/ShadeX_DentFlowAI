"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  Loader2,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { HANDOUT_UI_STRINGS } from "@/lib/i18n";
import { formatSriLankaPhoneDisplay } from "@/lib/handout";
import type { LanguageCode } from "@/lib/types";

interface ShareSidebarProps {
  phone: string | null;
  lang: LanguageCode;
  reminderDateLabel: string;
  hasMultiVisit: boolean;
  reminderEnabled: boolean;
  onToggleReminder: (checked: boolean) => void;
  pdpaConsent: boolean;
  onTogglePdpaConsent: (checked: boolean) => void;
  onOpenWhatsAppModal: () => void;
  onCopyWhatsAppMessage?: () => Promise<boolean> | boolean;
  onFinish?: () => Promise<void> | void;
  onDownloadPdf: () => void;
  isGeneratingPdf: boolean;
}

export function ShareSidebar({
  phone,
  lang,
  reminderDateLabel,
  hasMultiVisit,
  reminderEnabled,
  onToggleReminder,
  pdpaConsent,
  onTogglePdpaConsent,
  onOpenWhatsAppModal,
  onCopyWhatsAppMessage,
  onFinish,
  onDownloadPdf,
  isGeneratingPdf,
}: ShareSidebarProps) {
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const handleFinishClick = async () => {
    if (finishing) return;
    setFinishing(true);
    try {
      await onFinish?.();
    } finally {
      setFinishing(false);
    }
  };

  const handleCopyClick = async () => {
    if (!onCopyWhatsAppMessage) return;
    const ok = await onCopyWhatsAppMessage();
    if (ok) {
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2500);
    }
  };
  const ui = HANDOUT_UI_STRINGS[lang];
  const formattedPhone = formatSriLankaPhoneDisplay(phone);
  const localizedFont =
    lang === "si"
      ? "font-sinhala"
      : lang === "ta"
        ? "font-tamil"
        : "font-sans";

  return (
    <aside
      aria-label={ui.handoffTitle}
      className="no-print w-full rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6"
    >
      <p className="text-[11px] font-bold tracking-wider text-handout-teal uppercase">
        {ui.handoffEyebrow}
      </p>
      <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
        {ui.handoffTitle}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
        {ui.handoffDescription}
      </p>

      {/* Patient WhatsApp display card */}
      <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10.5px] font-semibold tracking-wider text-slate-400 uppercase">
            {ui.patientWhatsappLabel}
          </p>
          {formattedPhone ? (
            <p className="clinical-num mt-0.5 text-sm font-bold text-slate-900">
              {formattedPhone}
            </p>
          ) : (
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              {ui.noPhoneFallbackText}
            </p>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            formattedPhone
              ? "bg-handout-whatsapp-soft text-handout-whatsapp"
              : "bg-slate-200/70 text-slate-600"
          }`}
        >
          {formattedPhone ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : null}
          <span>{formattedPhone ? ui.verifiedBadge : ui.noPhoneBadge}</span>
        </span>
      </div>

      {/* UI-only Automated WhatsApp Reminders checkbox (matches screen 4.png) */}
      <label
        htmlFor="handout-reminder-toggle"
        className="mt-3.5 flex min-h-touch cursor-pointer items-start gap-3 rounded-xl border border-handout-whatsapp-border bg-handout-whatsapp-soft/80 p-3.5 transition-colors hover:bg-handout-whatsapp-soft"
      >
        <input
          id="handout-reminder-toggle"
          type="checkbox"
          checked={reminderEnabled}
          onChange={(e) => onToggleReminder(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-handout-teal focus:ring-2 focus:ring-handout-teal/40"
        />
        <span className="min-w-0">
          <span className="block text-sm font-bold text-slate-900">
            {ui.reminderTitle}
          </span>
          <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
            {hasMultiVisit
              ? ui.reminderDescription(reminderDateLabel)
              : "Send 6-month preventive recall reminder via WhatsApp"}
          </span>
        </span>
      </label>

      {/* Required M5.6 PDPA Privacy & Consent Checkbox (unchecked by default) */}
      <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <label
          htmlFor="pdpa-whatsapp-consent"
          className="flex min-h-touch cursor-pointer items-start gap-3"
        >
          <input
            id="pdpa-whatsapp-consent"
            type="checkbox"
            checked={pdpaConsent}
            onChange={(e) => onTogglePdpaConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-handout-teal focus:ring-2 focus:ring-handout-teal/40"
          />
          <span className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-handout-teal uppercase">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>PDPA Privacy &amp; WhatsApp Consent</span>
            </span>
            <span className="mt-1 block text-xs font-medium leading-relaxed text-slate-800">
              {ui.pdpaConsentExactEn}
            </span>
            {ui.pdpaConsentLocalized ? (
              <span
                className={`mt-1 block text-[11px] leading-relaxed text-slate-500 ${localizedFont}`}
              >
                {ui.pdpaConsentLocalized}
              </span>
            ) : null}
          </span>
        </label>
      </div>

      {/* Primary Action Buttons */}
      <div className="mt-5 space-y-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onOpenWhatsAppModal}
            disabled={!pdpaConsent}
            aria-describedby={!pdpaConsent ? "pdpa-consent-hint" : undefined}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-handout-whatsapp px-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-handout-whatsapp-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-whatsapp/40 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{ui.sendViaWhatsappBtn}</span>
          </button>

          {onCopyWhatsAppMessage ? (
            <button
              type="button"
              onClick={() => void handleCopyClick()}
              title="Copy pre-filled WhatsApp message (handy if WhatsApp Web isn't logged in)"
              aria-label="Copy WhatsApp message"
              className={`inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all active:scale-[0.98] ${
                copiedMessage
                  ? "border-handout-whatsapp-border bg-handout-whatsapp-soft text-handout-whatsapp"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {copiedMessage ? (
                <>
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          ) : null}
        </div>

        {!pdpaConsent ? (
          <p
            id="pdpa-consent-hint"
            className={`text-center text-[11.5px] text-slate-500 ${localizedFont}`}
          >
            {ui.pdpaHelperHint}
          </p>
        ) : null}

        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={isGeneratingPdf}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-handout-sky bg-white px-4 text-sm font-bold text-handout-sky transition-colors hover:bg-handout-sky-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-sky/40 focus-visible:ring-offset-1 disabled:cursor-wait disabled:opacity-60"
        >
          {isGeneratingPdf ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isGeneratingPdf ? ui.generatingPdfBtn : ui.printDownloadPdfBtn}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void handleFinishClick()}
          disabled={finishing}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-handout-teal px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-handout-teal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-teal/40 focus-visible:ring-offset-1 disabled:opacity-70"
        >
          {finishing ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : null}
          <span>{ui.finishReturnQueueBtn}</span>
        </button>
      </div>
    </aside>
  );
}
