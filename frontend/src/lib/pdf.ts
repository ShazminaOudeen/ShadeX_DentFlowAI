import type { LanguageCode } from "@/lib/types";
import { getLanguageOption } from "@/lib/i18n";

export interface PdfSavedInfo {
  fileName: string;
  fileSizeBytes: number;
  formattedSize: string;
  pageCount: number;
  languageMetaLabel: string;
}

export function buildPdfFileName(patientName: string): string {
  const slug = patientName
    .trim()
    .replace(/[^a-zA-Z0-9\s]+/g, "")
    .replace(/\s+/g, "_");
  return `${slug || "Patient"}_Dental_Plan.pdf`;
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Generates and downloads a crisp A4 PDF of the bilingual handout element.
 * Strictly awaits `document.fonts.ready` so Google Fonts Noto Sans Sinhala &
 * Noto Sans Tamil render clean Unicode ligatures without empty tofu boxes.
 */
export async function downloadHandoutA4Pdf(
  element: HTMLElement,
  patientName: string,
  lang: LanguageCode
): Promise<PdfSavedInfo> {
  if (typeof document !== "undefined" && "fonts" in document) {
    // Explicitly trigger Unicode subset loading for Google Fonts <link> stylesheet
    await Promise.allSettled([
      document.fonts.load('400 14px "Inter"'),
      document.fonts.load('700 14px "Inter"'),
      document.fonts.load('400 14px "Noto Sans Sinhala"', "සිංහල"),
      document.fonts.load('700 14px "Noto Sans Sinhala"', "සිංහල"),
      document.fonts.load('400 14px "Noto Sans Tamil"', "தமிழ்"),
      document.fonts.load('700 14px "Noto Sans Tamil"', "தமிழ்"),
    ]);
    await document.fonts.ready;
  }

  // Allow browser one animation frame after font readiness to finalize glyph layout
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  const targetDesktopWidth = Math.max(element.scrollWidth, 840);

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
    windowWidth: Math.max(
      typeof window !== "undefined" ? window.innerWidth : 1280,
      1024
    ),
    onclone: (clonedDoc) => {
      const clonedTarget = clonedDoc.getElementById(element.id);
      if (!clonedTarget) return;

      clonedTarget.style.width = `${targetDesktopWidth}px`;
      clonedTarget.style.maxWidth = "none";
      clonedTarget.style.boxShadow = "none";
      clonedTarget.style.borderRadius = "14px";
      clonedTarget.style.overflow = "hidden";
      clonedTarget.style.fontFamily =
        '"Inter", "Noto Sans Sinhala", "Noto Sans Tamil", system-ui, sans-serif';

      // html2canvas renders Inter text ~3-4px too low inside inline-flex rounded boxes.
      // Give badges/tiles clean symmetric padding and lift ONLY their inner text node inside
      // the cloned snapshot (zero impact on live browser UI).
      const liftInnerText = (el: Element, offsetPx: number) => {
        const htmlEl = el as HTMLElement;
        const text = htmlEl.textContent ?? "";
        htmlEl.textContent = "";
        const inner = clonedDoc.createElement("span");
        inner.textContent = text;
        inner.style.display = "inline-block";
        inner.style.position = "relative";
        inner.style.top = `${offsetPx}px`;
        inner.style.lineHeight = "1";
        htmlEl.appendChild(inner);
      };

      const style = clonedDoc.createElement("style");
      style.textContent = `
        #${element.id} [data-pdf-pill="true"] {
          display: inline-block !important;
          line-height: 1 !important;
          padding: 6px 11px !important;
          vertical-align: middle !important;
          overflow: visible !important;
          white-space: nowrap !important;
        }
        #${element.id} [data-pdf-badges="true"] > div > span {
          display: inline-block !important;
          line-height: 1 !important;
          padding: 6px 10px !important;
          vertical-align: middle !important;
          overflow: visible !important;
          white-space: nowrap !important;
        }
        #${element.id} [data-pdf-tile="true"] {
          display: block !important;
          text-align: center !important;
          height: 24px !important;
          line-height: 24px !important;
          padding: 0 !important;
          font-size: 9px !important;
          overflow: visible !important;
        }
      `;
      clonedDoc.head.appendChild(style);

      clonedTarget.querySelectorAll('[data-pdf-pill="true"]').forEach((el) => {
        liftInnerText(el, -6);
      });
      clonedTarget
        .querySelectorAll('[data-pdf-badges="true"] > div > span')
        .forEach((el) => {
          liftInnerText(el, -6.5);
        });
      clonedTarget.querySelectorAll('[data-pdf-tile="true"]').forEach((el) => {
        liftInnerText(el, -6);
      });
    },
  });

  const imgData = canvas.toDataURL("image/png", 1.0);
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginMm = 10;
  const printableWidthMm = pageWidthMm - marginMm * 2;
  const printableHeightMm = pageHeightMm - marginMm * 2;

  const naturalHeightMm = (canvas.height * printableWidthMm) / canvas.width;

  let renderWidthMm = printableWidthMm;
  let renderHeightMm = naturalHeightMm;

  // Scale slightly if marginally taller than one A4 sheet so single-sheet plans stay 1 Page A4
  if (
    naturalHeightMm > printableHeightMm &&
    naturalHeightMm <= printableHeightMm * 1.32
  ) {
    const fitRatio = printableHeightMm / naturalHeightMm;
    renderWidthMm = printableWidthMm * fitRatio;
    renderHeightMm = printableHeightMm;
  }

  const offsetXMm = (pageWidthMm - renderWidthMm) / 2;

  let pageCount = 1;
  if (renderHeightMm <= printableHeightMm) {
    pdf.addImage(
      imgData,
      "PNG",
      offsetXMm,
      marginMm,
      renderWidthMm,
      renderHeightMm,
      undefined,
      "FAST"
    );
  } else {
    let heightLeftMm = renderHeightMm;
    let positionYMm = marginMm;

    pdf.addImage(
      imgData,
      "PNG",
      offsetXMm,
      positionYMm,
      renderWidthMm,
      renderHeightMm,
      undefined,
      "FAST"
    );
    heightLeftMm -= printableHeightMm;

    while (heightLeftMm > 2) {
      positionYMm = heightLeftMm - renderHeightMm + marginMm;
      pdf.addPage();
      pageCount += 1;
      pdf.addImage(
        imgData,
        "PNG",
        offsetXMm,
        positionYMm,
        renderWidthMm,
        renderHeightMm,
        undefined,
        "FAST"
      );
      heightLeftMm -= printableHeightMm;
    }
  }

  const fileName = buildPdfFileName(patientName);
  const blob = pdf.output("blob");
  const fileSizeBytes = blob.size;

  // Trigger reliable client-side download via Blob URL
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  return {
    fileName,
    fileSizeBytes,
    formattedSize: formatByteSize(fileSizeBytes),
    pageCount,
    languageMetaLabel: getLanguageOption(lang).pdfMetaLabel,
  };
}
