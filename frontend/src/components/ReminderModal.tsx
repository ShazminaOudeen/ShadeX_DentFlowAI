"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, MessageSquare, PhoneOff, X } from "lucide-react";
import type { FollowUpStatus, LanguageCode } from "@/lib/types";
import {
  LANGUAGE_LABELS,
  UI_COPY,
  buildReminderMessage,
  buildWhatsAppUrl,
  normalizeSriLankanPhone,
} from "@/lib/followupI18n";

export interface FollowUpRecord {
  id: string;
  patient_id: string;
  quote_id: string;
  status: FollowUpStatus;
  next_visit_label: string;
  last_reminded_at: string | null;
  patient_name: string | null;
  patient_phone: string | null;
  preferred_lang: LanguageCode | null;
  allergy_note: string | null;
  chair_id: string | null;
  total_lkr: number;
  visit1_lkr: number;
  visit2_lkr: number;
  visit3_lkr: number;
  installment_split: boolean;
  is_multi_visit: boolean;
  procedure_summary: string;
  elapsed_seconds: number | null;
}

interface ReminderModalProps {
  item: FollowUpRecord | null;
  onClose: () => void;
  onMarkReminded: (followupId: string) => Promise<void>;
}

const LANG_OPTIONS: LanguageCode[] = ["en", "si", "ta"];

export function ReminderModal({
  item,
  onClose,
  onMarkReminded,
}: ReminderModalProps) {
  const [lang, setLang] = useState<LanguageCode>("en");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setLang(item.preferred_lang ?? "en");
      setError(null);
      setSubmitting(false);
    }
  }, [item]);

  if (!item) return null;

  const patientName = item.patient_name ?? "Patient";
  const remainingLkr = item.visit2_lkr + item.visit3_lkr;
  const message = buildReminderMessage(lang, {
    patientName,
    nextVisitLabel: item.next_visit_label || "Follow-up consultation",
    procedureSummary: item.procedure_summary,
    remainingLkr: remainingLkr > 0 ? remainingLkr : undefined,
  });

  const normalizedPhone = normalizeSriLankanPhone(item.patient_phone);
  const waUrl = buildWhatsAppUrl(item.patient_phone, message);
  const copy = UI_COPY[lang];

  async function handleLaunchWhatsApp() {
    if (!waUrl || !item || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onMarkReminded(item.id);
      window.open(waUrl, "_blank", "noopener,noreferrer");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not record reminder timestamp. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-xl border border-border bg-surface shadow-xl sm:rounded-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2
              id="reminder-modal-title"
              className="flex items-center gap-2 text-base font-semibold text-ink-primary"
            >
              <MessageSquare className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <span className="truncate">{copy.reminderTitle}</span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {patientName}
              {normalizedPhone ? (
                <span className="clinical-num"> · +{normalizedPhone}</span>
              ) : (
                " · No phone number on file"
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-secondary hover:bg-muted-surface hover:text-ink-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          {/* Language switcher */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-secondary">
                Reminder Language
              </span>
              {lang !== "en" ? (
                <span className="rounded border border-clinical-rct-border bg-clinical-rct-bg px-1.5 py-0.5 text-[11px] font-medium text-clinical-rct-text">
                  Draft copy — needs human review
                </span>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-muted-surface p-1">
              {LANG_OPTIONS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-pressed={lang === code}
                  className={`min-h-[38px] rounded-md px-2 text-xs font-medium transition-colors ${
                    lang === code
                      ? "bg-surface text-brand shadow-sm ring-1 ring-border"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>
          </div>

          {/* WhatsApp message preview */}
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              WhatsApp Message Preview (Simulated click-to-WhatsApp)
            </p>
            <div className="rounded-lg border border-emerald-200 bg-white p-3 text-sm leading-relaxed text-ink-primary whitespace-pre-wrap shadow-sm">
              {message}
            </div>
          </div>

          {!normalizedPhone ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-clinical-car-border bg-clinical-car-bg px-3 py-2.5 text-xs text-clinical-car-text"
            >
              <PhoneOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                No valid Sri Lankan phone number is saved for this patient.
                WhatsApp launch is disabled until a phone number is added.
              </span>
            </div>
          ) : null}

          <p className="text-xs text-ink-muted">{copy.pdpaNotice}</p>

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-clinical-car-border bg-clinical-car-bg px-3 py-2 text-xs text-clinical-car-text"
            >
              {error}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted-surface/50 px-5 py-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleLaunchWhatsApp}
            disabled={!waUrl || submitting}
            className="btn-primary w-full transition-all active:scale-[0.98] sm:w-auto"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{submitting ? "Updating..." : copy.openWhatsApp}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
