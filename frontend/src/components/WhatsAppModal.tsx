"use client";

import { useEffect } from "react";
import {
  CalendarCheck2,
  ExternalLink,
  MessageCircle,
  Pill,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import {
  buildAftercareChecklist,
  getLanguageOption,
  HANDOUT_UI_STRINGS,
  LANGUAGE_OPTIONS,
  type AftercareItemCopy,
} from "@/lib/i18n";
import {
  buildWhatsAppShareUrl,
  buildWhatsAppSummaryText,
  formatHandoutDates,
  formatLkr,
  groupFindingsByTooth,
  groupFindingsByVisit,
  type HandoutData,
} from "@/lib/handout";
import type { LanguageCode } from "@/lib/types";

interface WhatsAppModalProps {
  open: boolean;
  data: HandoutData;
  lang: LanguageCode;
  onSelectLang: (lang: LanguageCode) => void;
  pdpaConsent: boolean;
  onClose: () => void;
}

function MobileAftercareIcon({ type }: { type: AftercareItemCopy["icon"] }) {
  const cls = "h-4 w-4 text-handout-whatsapp";
  switch (type) {
    case "utensils":
      return <Utensils className={cls} aria-hidden="true" />;
    case "pill":
      return <Pill className={cls} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={cls} aria-hidden="true" />;
    case "calendar":
      return <CalendarCheck2 className={cls} aria-hidden="true" />;
  }
}

export function WhatsAppModal({
  open,
  data,
  lang,
  onSelectLang,
  pdpaConsent,
  onClose,
}: WhatsAppModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const ui = HANDOUT_UI_STRINGS[lang];
  const langMeta = getLanguageOption(lang);
  const localizedFont =
    lang === "si"
      ? "font-sinhala"
      : lang === "ta"
        ? "font-tamil"
        : "font-sans";

  const dates = formatHandoutDates(
    data.quote.approved_at ?? data.patient.created_at
  );
  const toothGroups = groupFindingsByTooth(data.findings, data.feeMap);
  const visitGroups = groupFindingsByVisit(
    data.findings,
    data.quote,
    data.feeMap
  );
  const hasMultiVisit = visitGroups.some((v) => v.stage >= 2);
  const aftercareItems = buildAftercareChecklist(
    hasMultiVisit ? dates.followUpWeekdayDate : null,
    hasMultiVisit
  );

  const primaryTooth = toothGroups[0];
  const additionalTeeth = toothGroups.slice(1);

  const summaryText = buildWhatsAppSummaryText(data, lang);
  const shareUrl = buildWhatsAppShareUrl(data.patient.phone, summaryText);

  const handleLaunchWhatsApp = () => {
    if (!pdpaConsent) return;
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-mobile-preview-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* iPhone 16 / 17 Pro Max preview card */}
      <div className="flex max-h-[92vh] w-full max-w-[392px] flex-col overflow-hidden rounded-[30px] border border-slate-200 bg-slate-50 shadow-2xl">
        {/* Top teal mobile header */}
        <div className="shrink-0 bg-handout-teal px-4 pt-4 pb-3.5 text-white">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 fill-current"
                  aria-hidden="true"
                >
                  <path d="M7.5 3C5 3 3.5 5 3.5 7.7c0 2.2.9 4.2 1.6 6.2.6 1.8 1.1 5.1 2.7 5.1 1.3 0 1.8-2.4 2.6-4.3.4-.9.9-1.4 1.6-1.4s1.2.5 1.6 1.4c.8 1.9 1.3 4.3 2.6 4.3 1.6 0 2.1-3.3 2.7-5.1.7-2 1.6-4 1.6-6.2C20.5 5 19 3 16.5 3c-1.8 0-3.1.9-4.5.9S9.3 3 7.5 3Z" />
                </svg>
              </div>

              <div className="min-w-0">
                <h2
                  id="whatsapp-mobile-preview-title"
                  className="truncate text-sm font-bold text-white"
                >
                  {data.patient.full_name} - {ui.mobilePlanSuffix}
                </h2>
                <p className="truncate text-[11px] text-teal-100">
                  {ui.clinicName} · {dates.reportDate}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <span className="rounded-md border border-white/35 px-2 py-0.5 text-[10.5px] font-bold tracking-wide text-white">
                {langMeta.mobileBadge}
              </span>

              <button
                type="button"
                onClick={onClose}
                aria-label={ui.whatsappOverlayCloseAria}
                className="inline-flex min-h-touch min-w-touch -mr-2 items-center justify-center rounded-full text-teal-100 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mobile 3-way language switcher inside dark teal pill */}
          <div
            role="group"
            aria-label="Mobile preview language"
            className="mt-3 grid grid-cols-3 rounded-full bg-handout-teal-dark p-1"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = opt.code === lang;
              const pillFont =
                opt.code === "si"
                  ? "font-sinhala"
                  : opt.code === "ta"
                    ? "font-tamil"
                    : "font-sans";
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onSelectLang(opt.code)}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-full px-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${pillFont} ${
                    active
                      ? "bg-white text-handout-teal shadow-sm"
                      : "text-teal-100 hover:text-white"
                  }`}
                >
                  {opt.mobilePillLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable iPhone handout body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* Patient greeting banner */}
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p
              className={`text-xs font-bold text-slate-900 ${localizedFont}`}
            >
              {ui.mobileGreetingBanner(data.patient.full_name)}
            </p>
          </div>

          {/* Priority tooth card matching iPhone Figma export */}
          {primaryTooth ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-start gap-3">
                {/* Mint tooth illustration with red + */}
                <div
                  aria-hidden="true"
                  className="relative flex h-16 w-14 shrink-0 items-center justify-center rounded-xl bg-handout-teal-soft text-handout-teal"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-9 w-9 fill-none stroke-current"
                    strokeWidth="1.6"
                  >
                    <path d="M7.5 3C5 3 3.5 5 3.5 7.7c0 2.2.9 4.2 1.6 6.2.6 1.8 1.1 5.1 2.7 5.1 1.3 0 1.8-2.4 2.6-4.3.4-.9.9-1.4 1.6-1.4s1.2.5 1.6 1.4c.8 1.9 1.3 4.3 2.6 4.3 1.6 0 2.1-3.3 2.7-5.1.7-2 1.6-4 1.6-6.2C20.5 5 19 3 16.5 3c-1.8 0-3.1.9-4.5.9S9.3 3 7.5 3Z" />
                  </svg>
                  <span className="absolute top-3 right-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-extrabold text-white">
                    +
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase">
                    {ui.mobilePriorityBadge(primaryTooth.toothFdi)}
                  </span>

                  <h3 className="mt-1.5 text-[13px] font-extrabold leading-snug text-slate-900">
                    Tooth {primaryTooth.toothFdi} ({primaryTooth.archNameEn}) —{" "}
                    {primaryTooth.conditionEn}
                  </h3>

                  <p className="mt-1 text-[11px] font-medium text-slate-700">
                    {primaryTooth.procedures
                      .map(
                        (p) => `${p.translation.code} — ${p.translation.name_en}`
                      )
                      .join(" · ")}
                  </p>

                  {lang !== "en" ? (
                    <p
                      className={`mt-1 text-[11px] leading-relaxed text-slate-500 ${localizedFont}`}
                    >
                      {ui.toothNumberPrefix(primaryTooth.toothFdi)} (
                      {lang === "si"
                        ? primaryTooth.archNameSi
                        : primaryTooth.archNameTa}
                      ) —{" "}
                      {lang === "si"
                        ? primaryTooth.conditionSi
                        : primaryTooth.conditionTa}
                    </p>
                  ) : null}
                </div>
              </div>

              {additionalTeeth.length > 0 ? (
                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
                  {additionalTeeth.map((tooth) => (
                    <div
                      key={tooth.toothFdi}
                      className="flex items-start justify-between gap-2 text-[11px]"
                    >
                      <span className="font-semibold text-slate-700">
                        Tooth {tooth.toothFdi} ({tooth.shortCode}):{" "}
                        {tooth.procedures
                          .map(
                            (p) =>
                              `${p.translation.code} — ${p.translation.name_en}`
                          )
                          .join(", ")}
                      </span>
                      <span className="clinical-num shrink-0 font-semibold text-handout-teal">
                        {formatLkr(tooth.subtotalLkr)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Mobile LKR Cost Roadmap card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-extrabold text-slate-900">
                {ui.mobileRoadmapTitle}
              </h3>
              <span className="clinical-num text-[11px] font-extrabold tracking-wider text-handout-teal uppercase">
                {ui.mobileVisitsBadge(visitGroups.length)}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {visitGroups.map((vg) => {
                const prefix = ui.visitStagePrefix(
                  vg.stage,
                  dates.followUpShortDate
                );
                const subSummary =
                  lang === "si"
                    ? vg.summaryTitleSi
                    : lang === "ta"
                      ? vg.summaryTitleTa
                      : null;

                return (
                  <div
                    key={vg.stage}
                    className="flex items-start justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">
                        {prefix.primary}: {vg.summaryTitleEn}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-slate-500">
                        {vg.items
                          .map((i) => `#${i.toothFdi} ${i.code} — ${i.plainEn}`)
                          .join(" · ")}
                      </p>
                      {lang !== "en" && prefix.secondary ? (
                        <p
                          className={`mt-0.5 text-[11px] text-slate-500 ${localizedFont}`}
                        >
                          {prefix.secondary}: {subSummary}
                        </p>
                      ) : null}
                    </div>

                    <span className="clinical-num shrink-0 text-xs font-bold text-slate-900">
                      {formatLkr(vg.subtotalLkr)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-1 flex items-baseline justify-between border-t border-slate-200 pt-3">
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  {ui.totalPlanLabel}
                </p>
                {ui.totalPlanSubLabel ? (
                  <p className={`text-[11px] text-slate-500 ${localizedFont}`}>
                    {ui.totalPlanSubLabel}
                  </p>
                ) : null}
              </div>

              <p className="clinical-num text-lg font-extrabold text-handout-teal">
                {formatLkr(data.quote.total_lkr)}
              </p>
            </div>
          </div>

          {/* Mobile Aftercare Checklist card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h3 className="mb-2.5 text-sm font-extrabold text-slate-900">
              {ui.aftercareTitle}
            </h3>
            <ul className="space-y-2">
              {aftercareItems.map((item) => {
                const sub =
                  lang === "si" ? item.si : lang === "ta" ? item.ta : null;
                return (
                  <li
                    key={item.id}
                    className="flex items-start gap-2.5 rounded-xl bg-handout-whatsapp-soft p-2.5"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white">
                      <MobileAftercareIcon type={item.icon} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">
                        {item.en}
                      </p>
                      {sub ? (
                        <p
                          className={`mt-0.5 text-[11px] leading-snug text-handout-whatsapp-ink ${localizedFont}`}
                        >
                          {sub}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Inspectable text-only wa.me payload */}
          <details className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
            <summary className="cursor-pointer font-semibold text-slate-600 select-none">
              {ui.whatsappOverlayTextPreviewLabel}
            </summary>
            <pre
              className={`mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-700 ${localizedFont}`}
            >
              {summaryText}
            </pre>
          </details>
        </div>

        {/* Bottom sticky real wa.me share CTA (required overlay send button) */}
        <div className="shrink-0 border-t border-slate-200 bg-white p-3.5">
          <button
            type="button"
            onClick={handleLaunchWhatsApp}
            disabled={!pdpaConsent}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-handout-whatsapp px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-handout-whatsapp-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-whatsapp/40 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{ui.whatsappOverlaySendBtn}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
