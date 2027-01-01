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

  const targetDesktopWidth = Math.max(element.scrollWidth, 794);

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
    windowWidth: Math.max(
      typeof window !== "undefined" ? window.innerWidth : 1280,
      960
    ),
    onclone: (clonedDoc) => {
      const clonedTarget = clonedDoc.getElementById(element.id);
      if (clonedTarget) {
        clonedTarget.style.width = `${targetDesktopWidth}px`;
        clonedTarget.style.maxWidth = "none";
        clonedTarget.style.boxShadow = "none";
        clonedTarget.style.fontFamily =
          '"Inter", "Noto Sans Sinhala", "Noto Sans Tamil", system-ui, sans-serif';
      }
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
