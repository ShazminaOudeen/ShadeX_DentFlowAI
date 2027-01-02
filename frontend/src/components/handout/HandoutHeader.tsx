"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, WifiOff } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { AllergyPill } from "@/components/StatusBadge";
import {
  HANDOUT_UI_STRINGS,
  LANGUAGE_OPTIONS,
} from "@/lib/i18n";
import { formatPatientCode } from "@/lib/handout";
import type { LanguageCode, Patient } from "@/lib/types";

interface HandoutHeaderProps {
  patient: Patient;
  lang: LanguageCode;
  onSelectLang: (lang: LanguageCode) => void;
  isOfflineFallback: boolean;
}

export function HandoutHeader({
  patient,
  lang,
  onSelectLang,
  isOfflineFallback,
}: HandoutHeaderProps) {
  const router = useRouter();
  const ui = HANDOUT_UI_STRINGS[lang];

  return (
    <header className="no-print mx-auto w-full max-w-[1220px]">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-sm sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Back button + Tooth emblem + title + patient & clinic subtitle */}
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push(`/patients/${patient.id}`);
              }
            }}
            aria-label="Go back"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-teal/40"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <BrandMark size="lg" />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {ui.pageTitle}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                <Lock className="h-3 w-3 text-handout-teal" aria-hidden="true" />
                <span>{ui.readOnlyLockedBadge}</span>
              </span>
              <AllergyPill note={patient.allergy_note} />
            </div>

            <p className="mt-0.5 truncate text-xs text-slate-500 sm:text-sm">
              <span className="font-medium text-slate-600">
                {patient.full_name} ({formatPatientCode(patient.id)})
              </span>{" "}
              · {ui.clinicName} · {ui.clinicLocation}
            </p>

            {isOfflineFallback ? (
              <p
                role="status"
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-amber-700"
              >
                <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{ui.offlineFallbackNotice}</span>
              </p>
            ) : null}
          </div>
        </div>

        {/* Right: Trilingual Switcher Pill (M5.2) */}
        <div
          role="group"
          aria-label="Handout display language"
          className="inline-flex w-full flex-wrap items-center rounded-full border border-slate-200 bg-slate-50 p-1 sm:w-auto sm:flex-nowrap"
        >
          {LANGUAGE_OPTIONS.map((option) => {
            const active = option.code === lang;
            const fontClass =
              option.code === "si"
                ? "font-sinhala"
                : option.code === "ta"
                  ? "font-tamil"
                  : "font-sans";

            return (
              <button
                key={option.code}
                type="button"
                onClick={() => onSelectLang(option.code)}
                aria-pressed={active}
                className={`min-h-touch flex-1 rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-teal/40 sm:flex-initial sm:px-5 sm:text-sm ${fontClass} ${
                  active
                    ? "bg-handout-teal text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {option.pillLabel}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
