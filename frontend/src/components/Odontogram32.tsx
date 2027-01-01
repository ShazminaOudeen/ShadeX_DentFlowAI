"use client";

import type { ToothFinding } from "@/lib/types";

const UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
const UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
const LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

function ToothGlyph({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 5.5c-1.5-1.5-4.5-2-6.2-.2C4.2 7 4.4 10 5.3 12.6c.8 2.4 1.2 6.4 2.8 6.4 1.2 0 1.4-2.8 2.4-4.2.5-.7 2.5-.7 3 0 1 1.4 1.2 4.2 2.4 4.2 1.6 0 2-4 2.8-6.4.9-2.6 1.1-5.6-.5-7.3-1.7-1.8-4.7-1.3-6.2.2Z" />
    </svg>
  );
}

function getToothTone(codes: string[]): {
  tileClass: string;
  primaryCode: string | null;
} {
  if (codes.length === 0) {
    return {
      tileClass:
        "border-border bg-surface text-ink-primary hover:border-brand hover:bg-brand-soft/40",
      primaryCode: null,
    };
  }
  const upper = codes.map((c) => c.toUpperCase());
  // Priority: CAR (alert) > RCT/CRN (endodontic/crown) > SCL (hygiene) > FIL/EXT/other
  if (upper.includes("CAR")) {
    return {
      tileClass:
        "border-clinical-car-border bg-clinical-car-bg text-clinical-car-text hover:border-clinical-car-text",
      primaryCode: "CAR",
    };
  }
  if (upper.includes("RCT") || upper.includes("CRN") || upper.includes("CBU")) {
    const code = upper.includes("RCT")
      ? "RCT"
      : upper.includes("CRN")
        ? "CRN"
        : "CBU";
    return {
      tileClass:
        "border-clinical-rct-border bg-clinical-rct-bg text-clinical-rct-text hover:border-clinical-rct-text",
      primaryCode: code,
    };
  }
  if (upper.includes("SCL")) {
    return {
      tileClass:
        "border-clinical-scl-border bg-clinical-scl-bg text-clinical-scl-text hover:border-clinical-scl-text",
      primaryCode: "SCL",
    };
  }
  return {
    tileClass:
      "border-clinical-neutral-border bg-clinical-neutral-bg text-clinical-neutral-text hover:border-ink-secondary",
    primaryCode: upper[0],
  };
}

interface Odontogram32Props {
  findings: ToothFinding[];
  selectedTooth?: number | null;
  onSelectTooth?: (toothFdi: number) => void;
  /** Compact strip variant for Quote (M4) / Handout (M5) */
  compact?: boolean;
  readOnly?: boolean;
}

export function Odontogram32({
  findings,
  selectedTooth = null,
  onSelectTooth,
  compact = false,
  readOnly = false,
}: Odontogram32Props) {
  const findingsByTooth = findings.reduce<Record<number, ToothFinding[]>>(
    (acc, item) => {
      if (!acc[item.tooth_fdi]) acc[item.tooth_fdi] = [];
      acc[item.tooth_fdi].push(item);
      return acc;
    },
    {}
  );

  const renderTile = (fdi: number) => {
    const items = findingsByTooth[fdi] ?? [];
    const codes = items.map((i) => i.procedure_code);
    const { tileClass, primaryCode } = getToothTone(codes);
    const isSelected = selectedTooth === fdi;

    const label =
      items.length > 0
        ? `Tooth ${fdi}: ${codes.join(", ")}`
        : `Tooth ${fdi}: no findings`;

    return (
      <button
        key={fdi}
        type="button"
        disabled={readOnly && !onSelectTooth}
        onClick={() => onSelectTooth?.(fdi)}
        aria-label={label}
        aria-pressed={isSelected}
        className={`relative flex shrink-0 flex-col items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-default ${
          compact
            ? "min-h-[44px] w-[44px] gap-0.5 px-0.5 py-1"
            : "min-h-[60px] min-w-[44px] flex-1 gap-0.5 px-1 py-1.5"
        } ${tileClass} ${isSelected ? "ring-2 ring-brand ring-offset-1" : ""}`}
      >
        <span className="clinical-num text-[11px] font-semibold leading-none">
          {fdi}
        </span>

        {!compact ? (
          <ToothGlyph className="my-0.5 h-5 w-5 opacity-85" />
        ) : null}

        {primaryCode ? (
          <span className="clinical-num text-[9px] font-bold uppercase leading-none tracking-wide">
            {items.length > 1 ? `${primaryCode}+` : primaryCode}
          </span>
        ) : (
          <span className="h-[9px]" aria-hidden="true" />
        )}

        {items.length > 1 ? (
          <span
            className="clinical-num absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded bg-brand px-1 text-[9px] font-bold text-white"
            aria-hidden="true"
          >
            {items.length}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className={compact ? "min-w-[740px] space-y-2" : "min-w-[760px] space-y-4"}>
        {/* Upper Arch */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            <span>Upper Arch &middot; Q1 (18–11) | Q2 (21–28)</span>
            <span>Maxillary</span>
          </div>
          <div className="flex items-stretch gap-1">
            <div className="flex flex-1 gap-1">{UPPER_RIGHT.map(renderTile)}</div>
            <div className="mx-1 w-px self-stretch bg-border-strong" aria-hidden="true" />
            <div className="flex flex-1 gap-1">{UPPER_LEFT.map(renderTile)}</div>
          </div>
        </div>

        {/* Occlusal plane divider */}
        <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
          <div className="h-px flex-1 bg-border" />
          <span>R &middot; Occlusal Plane &middot; L</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Lower Arch */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            <span>Lower Arch &middot; Q4 (48–41) | Q3 (31–38)</span>
            <span>Mandibular</span>
          </div>
          <div className="flex items-stretch gap-1">
            <div className="flex flex-1 gap-1">{LOWER_RIGHT.map(renderTile)}</div>
            <div className="mx-1 w-px self-stretch bg-border-strong" aria-hidden="true" />
            <div className="flex flex-1 gap-1">{LOWER_LEFT.map(renderTile)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
