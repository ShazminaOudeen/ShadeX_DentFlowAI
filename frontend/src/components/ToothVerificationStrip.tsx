"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { FeeScheduleItem } from "@/lib/types";
import { ToothPopover, type QuoteLineItem } from "./ToothPopover";

const UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
const UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
const LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

type ToothTone = "car" | "rct" | "scl" | "neutral";

function resolveToothTone(items: QuoteLineItem[]): ToothTone {
  const codes = items.map((i) => i.procedure_code.toUpperCase());
  if (codes.some((c) => c === "CAR")) return "car";
  if (codes.some((c) => c === "RCT" || c === "CRN" || c === "CBU")) return "rct";
  if (codes.some((c) => c === "SCL")) return "scl";
  return "neutral";
}

const TONE_TILE_CLASS: Record<ToothTone, string> = {
  car: "border-clinical-car-border bg-clinical-car-bg text-clinical-car-text hover:brightness-95",
  rct: "border-clinical-rct-border bg-clinical-rct-bg text-clinical-rct-text hover:brightness-95",
  scl: "border-clinical-scl-border bg-clinical-scl-bg text-clinical-scl-text hover:brightness-95",
  neutral:
    "border-clinical-neutral-border bg-clinical-neutral-bg text-clinical-neutral-text hover:brightness-95",
};

interface ToothVerificationStripProps {
  items: QuoteLineItem[];
  fees: FeeScheduleItem[];
}

export function ToothVerificationStrip({
  items,
  fees,
}: ToothVerificationStripProps) {
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  const closePopover = () => {
    setSelectedTooth(null);
    setAnchorRect(null);
  };

  const itemsByTooth = new Map<number, QuoteLineItem[]>();
  for (const item of items) {
    const existing = itemsByTooth.get(item.tooth_fdi) ?? [];
    existing.push(item);
    itemsByTooth.set(item.tooth_fdi, existing);
  }

  const activeToothItems =
    selectedTooth !== null ? itemsByTooth.get(selectedTooth) ?? [] : [];

  const renderToothTile = (fdi: number) => {
    const toothItems = itemsByTooth.get(fdi);
    const hasFindings = Boolean(toothItems && toothItems.length > 0);
    const isSelected = selectedTooth === fdi;

    if (!hasFindings || !toothItems) {
      return (
        <div
          key={fdi}
          className="flex h-11 min-w-[34px] flex-col items-center justify-center rounded-md border border-border bg-muted-surface/40 text-xs text-ink-muted"
          aria-label={`Tooth ${fdi}: no findings`}
        >
          <span className="clinical-num font-medium">{fdi}</span>
        </div>
      );
    }

    const tone = resolveToothTone(toothItems);
    const primaryCode = toothItems[0].procedure_code.toUpperCase();

    return (
      <button
        key={fdi}
        type="button"
        onClick={(e) => {
          if (isSelected) {
            closePopover();
          } else {
            setAnchorRect(e.currentTarget.getBoundingClientRect());
            setSelectedTooth(fdi);
          }
        }}
        aria-expanded={isSelected}
        aria-label={`Tooth ${fdi}: ${toothItems.length} procedure(s). Click to inspect.`}
        className={`relative flex h-11 min-w-[34px] flex-col items-center justify-center rounded-md border px-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${TONE_TILE_CLASS[tone]} ${
          isSelected ? "ring-2 ring-brand ring-offset-1" : ""
        }`}
      >
        <span className="clinical-num text-xs font-bold leading-tight">
          {fdi}
        </span>
        <span className="text-[10px] font-semibold leading-tight tracking-tight">
          {primaryCode}
        </span>
        {toothItems.length > 1 ? (
          <span className="clinical-num absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink-primary text-[10px] font-bold text-white">
            {toothItems.length}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-ink-primary">
            32-Tooth FDI Verification
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {itemsByTooth.size} {itemsByTooth.size === 1 ? "tooth" : "teeth"} mapped
          </span>
        </div>

        {/* Clinical Legend */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-clinical-car-border bg-clinical-car-bg px-2 py-0.5 font-medium text-clinical-car-text">
            <span className="h-2 w-2 rounded-full bg-clinical-car-text" />
            Caries / Filling
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-clinical-rct-border bg-clinical-rct-bg px-2 py-0.5 font-medium text-clinical-rct-text">
            <span className="h-2 w-2 rounded-full bg-clinical-rct-text" />
            RCT / Crown
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-clinical-scl-border bg-clinical-scl-bg px-2 py-0.5 font-medium text-clinical-scl-text">
            <span className="h-2 w-2 rounded-full bg-clinical-scl-text" />
            Scaling
          </span>
        </div>
      </div>

      {/* Upper & Lower Arches */}
      <div className="space-y-2 overflow-x-auto pb-1">
        <div className="grid min-w-[680px] grid-cols-2 gap-4">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Upper Right (18–11)
            </p>
            <div className="grid grid-cols-8 gap-1">
              {UPPER_RIGHT.map(renderToothTile)}
            </div>
          </div>
          <div>
            <p className="mb-1 text-right text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Upper Left (21–28)
            </p>
            <div className="grid grid-cols-8 gap-1">
              {UPPER_LEFT.map(renderToothTile)}
            </div>
          </div>
        </div>

        <div className="grid min-w-[680px] grid-cols-2 gap-4">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Lower Right (48–41)
            </p>
            <div className="grid grid-cols-8 gap-1">
              {LOWER_RIGHT.map(renderToothTile)}
            </div>
          </div>
          <div>
            <p className="mb-1 text-right text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Lower Left (31–38)
            </p>
            <div className="grid grid-cols-8 gap-1">
              {LOWER_LEFT.map(renderToothTile)}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2 text-xs text-ink-muted">
        Tap any highlighted tooth above to inspect stacked procedures and its LKR subtotal.
      </p>

      {selectedTooth !== null && activeToothItems.length > 0 ? (
        <ToothPopover
          toothFdi={selectedTooth}
          items={activeToothItems}
          fees={fees}
          anchorRect={anchorRect}
          onClose={closePopover}
        />
      ) : null}
    </section>
  );
}
