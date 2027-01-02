"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PdfHandout } from "@/components/PdfHandout";
import { useRole } from "@/components/RoleProvider";
import { HandoutHeader } from "@/components/handout/HandoutHeader";
import {
  HandoutLoadingSkeleton,
  HandoutNotFoundState,
  HandoutNotReadyState,
} from "@/components/handout/HandoutStates";
import { PdfSavedModal } from "@/components/handout/PdfSavedModal";
import { ShareSidebar } from "@/components/handout/ShareSidebar";
import {
  buildWhatsAppShareUrl,
  buildWhatsAppSummaryText,
  formatHandoutDates,
  getHandoutData,
  groupFindingsByVisit,
  type HandoutResult,
} from "@/lib/handout";
import { updatePatientStatus } from "@/lib/api";
import { downloadHandoutA4Pdf, type PdfSavedInfo } from "@/lib/pdf";
import type { LanguageCode } from "@/lib/types";

interface HandoutPageProps {
  params: {
    id: string;
  };
  searchParams?: {
    quote?: string;
  };
}

export default function HandoutPage({ params, searchParams }: HandoutPageProps) {
  const router = useRouter();
  const { isReceptionist } = useRole();
  const patientId = decodeURIComponent(params.id);
  const requestedQuoteId = searchParams?.quote?.trim() || null;
  const sheetRef = useRef<HTMLDivElement>(null);

  const [result, setResult] = useState<HandoutResult | null>(null);
  const [lang, setLang] = useState<LanguageCode>("en");
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(true);
  const [pdpaConsent, setPdpaConsent] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [pdfSavedInfo, setPdfSavedInfo] = useState<PdfSavedInfo | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setResult(null);
    setPdpaConsent(false);
    setPdfSavedInfo(null);
    setPdfError(null);

    getHandoutData(patientId, requestedQuoteId).then((fetched) => {
      if (!active) return;
      setResult(fetched);
      if (fetched.status === "ok") {
        setLang(fetched.data.patient.preferred_lang);
      }
    });

    return () => {
      active = false;
    };
  }, [patientId, requestedQuoteId]);

  const handleDownloadPdf = useCallback(async () => {
    if (!result || result.status !== "ok" || !sheetRef.current) return;
    setIsGeneratingPdf(true);
    setPdfError(null);
    try {
      const saved = await downloadHandoutA4Pdf(
        sheetRef.current,
        result.data.patient.full_name,
        lang
      );
      setPdfSavedInfo(saved);
    } catch {
      setPdfError(
        "PDF export encountered an issue — opening browser print dialog as fallback."
      );
      window.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  }, [result, lang]);

  const handlePrintCopy = useCallback(() => {
    setPdfSavedInfo(null);
    setTimeout(() => {
      window.print();
    }, 120);
  }, []);

  if (!result) {
    return <HandoutLoadingSkeleton />;
  }

  if (result.status === "not_found") {
    return <HandoutNotFoundState patientId={result.patientId} />;
  }

  if (result.status === "not_ready") {
    return (
      <HandoutNotReadyState
        patient={result.patient}
        isReceptionist={isReceptionist}
      />
    );
  }

  const { data } = result;
  const dates = formatHandoutDates(
    data.quote.approved_at ?? data.patient.created_at
  );
  const visitGroups = groupFindingsByVisit(
    data.findings,
    data.quote,
    data.feeMap
  );
  const hasMultiVisit = visitGroups.some((v) => v.stage >= 2);

  return (
    <div className="min-h-screen bg-slate-100 px-3.5 py-5 sm:px-6 sm:py-7 lg:px-8 print:min-h-0 print:bg-white print:p-0">
      <HandoutHeader
        patient={data.patient}
        lang={lang}
        onSelectLang={setLang}
        isOfflineFallback={data.source === "mock-fallback"}
      />

      {pdfError ? (
        <div
          role="alert"
          className="no-print mx-auto mt-3 max-w-[1220px] rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800"
        >
          {pdfError}
        </div>
      ) : null}

      <main className="mx-auto mt-5 grid w-full max-w-[1220px] grid-cols-1 items-start gap-6 lg:grid-cols-12 print:mt-0 print:block print:max-w-none">
        <div className="lg:col-span-8">
          <PdfHandout ref={sheetRef} data={data} lang={lang} />
        </div>

        <div className="lg:col-span-4">
          <ShareSidebar
            phone={data.patient.phone}
            lang={lang}
            reminderDateLabel={dates.reminderWeekdayDate}
            hasMultiVisit={hasMultiVisit}
            reminderEnabled={reminderEnabled}
            onToggleReminder={setReminderEnabled}
            pdpaConsent={pdpaConsent}
            onTogglePdpaConsent={setPdpaConsent}
            onOpenWhatsAppModal={() => {
              if (!pdpaConsent) return;
              const summaryText = buildWhatsAppSummaryText(data, lang);
              const shareUrl = buildWhatsAppShareUrl(
                data.patient.phone,
                summaryText
              );
              window.open(shareUrl, "_blank", "noopener,noreferrer");
              if (data.patient.status !== "completed") {
                void updatePatientStatus(data.patient.id, "completed").catch(() => {
                  // Non-fatal: share link already opened
                });
              }
            }}
            onCopyWhatsAppMessage={async () => {
              try {
                const summaryText = buildWhatsAppSummaryText(data, lang);
                await navigator.clipboard.writeText(summaryText);
                return true;
              } catch {
                return false;
              }
            }}
            onFinish={async () => {
              if (data.patient.status !== "completed") {
                try {
                  await updatePatientStatus(data.patient.id, "completed");
                } catch {
                  // Non-fatal: still return user to queue
                }
              }
              router.push("/queue");
            }}
            onDownloadPdf={handleDownloadPdf}
            isGeneratingPdf={isGeneratingPdf}
          />
        </div>
      </main>

      <PdfSavedModal
        info={pdfSavedInfo}
        lang={lang}
        onClose={() => setPdfSavedInfo(null)}
        onPrintCopy={handlePrintCopy}
      />
    </div>
  );
}
