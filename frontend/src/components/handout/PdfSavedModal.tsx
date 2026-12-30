"use client";

import { useEffect } from "react";
import { FileCheck2, X } from "lucide-react";
import { HANDOUT_UI_STRINGS } from "@/lib/i18n";
import type { PdfSavedInfo } from "@/lib/pdf";
import type { LanguageCode } from "@/lib/types";

interface PdfSavedModalProps {
  info: PdfSavedInfo | null;
  lang: LanguageCode;
  onClose: () => void;
  onPrintCopy: () => void;
}

export function PdfSavedModal({
  info,
  lang,
  onClose,
  onPrintCopy,
}: PdfSavedModalProps) {
  useEffect(() => {
    if (!info) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [info, onClose]);

  if (!info) return null;

  const ui = HANDOUT_UI_STRINGS[lang];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-saved-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[436px] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
        {/* Top-right close button (44px touch target) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close PDF confirmation modal"
          className="absolute top-3.5 right-3.5 inline-flex min-h-touch min-w-touch items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-teal/40"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Mint file-check emblem */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-handout-whatsapp-soft">
          <FileCheck2
            className="h-8 w-8 text-handout-whatsapp"
            aria-hidden="true"
          />
        </div>

        <h2
          id="pdf-saved-modal-title"
          className="mt-4 text-center text-xl font-extrabold tracking-tight text-slate-900"
        >
          {ui.pdfModalTitle}
        </h2>
        <p className="mt-1.5 text-center text-sm text-slate-500">
          {ui.pdfModalSubtitle}
        </p>

        {/* Saved file metadata card */}
        <div className="mt-5 flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
          <div
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-200 bg-red-50 text-xs font-extrabold tracking-wide text-red-600"
          >
            PDF
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">
              {info.fileName}
            </p>
            <p className="clinical-num mt-0.5 truncate text-xs text-slate-500">
              {info.languageMetaLabel} · {info.pageCount}{" "}
              {info.pageCount === 1 ? "Page" : "Pages"} A4 ·{" "}
              {info.formattedSize}
            </p>
          </div>
        </div>

        {/* Action row: Print Copy | Done */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onPrintCopy}
            className="inline-flex min-h-[46px] items-center justify-center rounded-xl border-[1.5px] border-handout-sky bg-white px-4 text-sm font-bold text-handout-sky transition-colors hover:bg-handout-sky-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-sky/40"
          >
            {ui.pdfModalPrintBtn}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-handout-teal px-4 text-sm font-bold text-white transition-colors hover:bg-handout-teal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-teal/40"
          >
            {ui.pdfModalDoneBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
