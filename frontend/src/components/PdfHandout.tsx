import { forwardRef } from "react";
import { AftercareList } from "@/components/handout/AftercareList";
import { CostRoadmap } from "@/components/handout/CostRoadmap";
import { ToothMiniMap } from "@/components/handout/ToothMiniMap";
import {
  buildAftercareChecklist,
  getLanguageOption,
  HANDOUT_UI_STRINGS,
} from "@/lib/i18n";
import {
  formatHandoutDates,
  formatPatientCode,
  groupFindingsByTooth,
  groupFindingsByVisit,
  type HandoutData,
} from "@/lib/handout";
import type { LanguageCode } from "@/lib/types";

interface PdfHandoutProps {
  data: HandoutData;
  lang: LanguageCode;
}

export const PdfHandout = forwardRef<HTMLDivElement, PdfHandoutProps>(
  function PdfHandout({ data, lang }, ref) {
    const ui = HANDOUT_UI_STRINGS[lang];
    const langMeta = getLanguageOption(lang);
    const dates = formatHandoutDates(
      data.quote.approved_at ?? data.patient.created_at
    );

    const toothGroups = groupFindingsByTooth(data.findings, data.feeMap);
    const visitGroups = groupFindingsByVisit(
      data.findings,
      data.quote,
      data.feeMap
    );
    const nextStageGroup = visitGroups.find((v) => v.stage >= 2);
    const hasMultiVisit = Boolean(nextStageGroup);
    const nextVisitStage: 2 | 3 = nextStageGroup?.stage === 3 ? 3 : 2;
    const aftercareItems = buildAftercareChecklist(
      hasMultiVisit ? dates.followUpWeekdayDate : null,
      hasMultiVisit,
      nextVisitStage
    );

    return (
      <div className="rounded-2xl border-2 border-dashed border-handout-frame bg-slate-50/70 p-3.5 sm:p-6 print:border-none print:bg-white print:p-0">
        {/* Top frame caption (hidden on print) */}
        <div className="no-print mb-3.5 flex items-center justify-between gap-2 px-1">
          <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            {ui.reportFrameLabel}
          </span>
          <span className="text-xs font-bold tracking-wide text-handout-teal">
            {langMeta.shortBadge}
          </span>
        </div>

        {/* Exportable A4 white report sheet */}
        <article
          id="dentflow-a4-handout"
          ref={ref}
          aria-label="Printable A4 Patient Dental Handout"
          className="print-handout-sheet overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-md"
        >
          {/* Deep teal clinic header */}
          <div className="bg-handout-teal px-5 py-4 text-white sm:px-6 sm:py-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-teal-100 uppercase">
                  {ui.clinicBannerUpper}
                </p>
                <h2 className="mt-1 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  {ui.patientLabel}: {data.patient.full_name} (
                  {formatPatientCode(data.patient.id)})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
                <p className="clinical-num font-mono text-xs font-medium text-teal-50">
                  {ui.dateLabel}: {dates.reportDate}
                </p>
                {data.patient.allergy_note ? (
                  <span
                    data-pdf-pill="true"
                    className="inline-flex items-center rounded-md bg-red-600/95 px-2.5 py-1 text-[10.5px] font-bold leading-none text-white whitespace-nowrap"
                  >
                    Allergy: {data.patient.allergy_note}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Main handout body */}
          <div className="p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <ToothMiniMap
                  toothGroups={toothGroups}
                  totalFindingsCount={data.findings.length}
                  lang={lang}
                />
              </div>

              <div className="md:col-span-7">
                <CostRoadmap
                  visitGroups={visitGroups}
                  followUpShortDate={dates.followUpShortDate}
                  adjustmentLkr={data.quote.adjustment_lkr}
                  totalLkr={data.quote.total_lkr}
                  lang={lang}
                />
              </div>
            </div>

            {/* Bulleted Aftercare Checklist */}
            <AftercareList items={aftercareItems} lang={lang} />

            {/* Dentist & QR placeholder footer */}
            <footer className="mt-5 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs text-slate-600">
                  <strong className="font-bold text-slate-900">
                    {ui.dentistName}
                  </strong>{" "}
                  <span>{ui.dentistReg}</span>
                </p>
                <p className="clinical-num mt-0.5 font-mono text-[11px] text-slate-500">
                  {ui.clinicTel}
                </p>
              </div>

              <div className="flex items-center gap-2.5 self-start sm:self-auto">
                <p className="text-right text-[10.5px] leading-tight text-slate-400">
                  {ui.qrScanCaptionLine1}
                  <br />
                  {ui.qrScanCaptionLine2}
                </p>

                {/* Visual QR placeholder matching screen 4.png */}
                <div
                  aria-label="Clinic WhatsApp plan QR placeholder"
                  role="img"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-slate-800 bg-white p-1"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-full w-full fill-slate-900"
                    aria-hidden="true"
                  >
                    <path d="M3 3h7v7H3V3Zm2 2v3h3V5H5Zm9-2h7v7h-7V3Zm2 2v3h3V5h-3ZM3 14h7v7H3v-7Zm2 2v3h3v-3H5Zm9-2h3v3h-3v-3Zm4 0h3v3h-3v-3Zm-4 4h3v3h-3v-3Zm4 2h3v1h-3v-1Z" />
                  </svg>
                </div>
              </div>
            </footer>
          </div>
        </article>
      </div>
    );
  }
);
