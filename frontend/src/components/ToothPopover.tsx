"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { PROCEDURE_LABELS_EN, type FeeScheduleItem, type ToothFinding } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

export interface QuoteLineItem extends ToothFinding {
  lineId: string;
  adjustment_lkr: number;
}

interface ToothPopoverProps {
  toothFdi: number;
  items: QuoteLineItem[];
  fees: FeeScheduleItem[];
  onClose: () => void;
}

function getQuadrantLabel(fdi: number): string {
  const q = Math.floor(fdi / 10);
  const pos = fdi % 10;
  if (q === 1) return `UR${pos}`;
  if (q === 2) return `UL${pos}`;
  if (q === 3) return `LL${pos}`;
  if (q === 4) return `LR${pos}`;
  return `FDI ${fdi}`;
}

export function formatLkr(amount: number): string {
  return `LKR ${amount.toLocaleString("en-LK")}`;
}

export function ToothPopover({ toothFdi, items, fees, onClose }: ToothPopoverProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const feeMap = new Map(fees.map((f) => [f.code.toUpperCase(), f]));

  const toothTotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.fee_lkr - item.adjustment_lkr),
    0
  );

  return (
    <div
      role="dialog"
      aria-label={`Tooth ${toothFdi} procedures`}
      className="z-30 w-full max-w-md rounded-xl border border-border-strong bg-surface p-4 shadow-lg"
    >
      <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="clinical-num text-base font-semibold text-ink-primary">
              Tooth {toothFdi}
            </span>
            <span className="rounded bg-muted-surface px-1.5 py-0.5 text-xs font-medium text-ink-secondary">
              {getQuadrantLabel(toothFdi)}
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            {items.length} stacked {items.length === 1 ? "procedure" : "procedures"}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tooth popover"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-muted-surface hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <ul className="space-y-2">
        {items.map((item) => {
          const codeUpper = item.procedure_code.toUpperCase();
          const feeInfo = feeMap.get(codeUpper);
          const label =
            feeInfo?.name_en ??
            PROCEDURE_LABELS_EN[codeUpper as keyof typeof PROCEDURE_LABELS_EN] ??
            item.procedure_code;
          const net = Math.max(0, item.fee_lkr - item.adjustment_lkr);

          return (
            <li
              key={item.lineId}
              className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted-surface/50 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge code={codeUpper} />
                  <span className="text-xs font-medium text-ink-secondary">
                    Visit {item.visit_stage}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-medium text-ink-primary">
                  {label}
                </p>
                <p className="text-xs text-ink-muted capitalize">
                  {item.surface} · {item.condition}
                </p>
              </div>
              <span className="clinical-num shrink-0 text-sm font-semibold text-ink-primary">
                {formatLkr(net)}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
        <span className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
          Tooth {toothFdi} Subtotal
        </span>
        <span className="clinical-num text-sm font-bold text-brand">
          {formatLkr(toothTotal)}
        </span>
      </div>
    </div>
  );
}
