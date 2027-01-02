"use client";

import { useEffect, useRef, useState } from "react";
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
  anchorRect: DOMRect | null;
  onClose: () => void;
}

const POPOVER_WIDTH = 280;
const VIEWPORT_PADDING = 12;
const GAP = 8;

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

export function ToothPopover({
  toothFdi,
  items,
  fees,
  anchorRect,
  onClose,
}: ToothPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    arrowLeft: number;
    placedAbove: boolean;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onScroll = (e: Event) => {
      if (
        popoverRef.current &&
        e.target instanceof Node &&
        popoverRef.current.contains(e.target)
      ) {
        return;
      }
      onClose();
    };
    const onResize = () => onClose();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [onClose]);

  useEffect(() => {
    if (!anchorRect) {
      setPosition(null);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(POPOVER_WIDTH, vw - VIEWPORT_PADDING * 2);
    const toothCenterX = anchorRect.left + anchorRect.width / 2;

    const rawLeft = toothCenterX - width / 2;
    const left = Math.max(
      VIEWPORT_PADDING,
      Math.min(rawLeft, vw - width - VIEWPORT_PADDING)
    );
    const arrowLeft = Math.max(16, Math.min(toothCenterX - left, width - 16));

    // Estimate popover height; flip above tooth if too close to bottom edge
    const estHeight = Math.min(280, 96 + items.length * 60);
    const spaceBelow = vh - anchorRect.bottom - GAP;
    const placedAbove = spaceBelow < estHeight && anchorRect.top > estHeight;
    const top = placedAbove
      ? Math.max(VIEWPORT_PADDING, anchorRect.top - estHeight - GAP)
      : anchorRect.bottom + GAP;

    setPosition({ top, left, arrowLeft, placedAbove });
  }, [anchorRect, items.length]);

  const feeMap = new Map(fees.map((f) => [f.code.toUpperCase(), f]));

  const toothTotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.fee_lkr - item.adjustment_lkr),
    0
  );

  const style: React.CSSProperties = position
    ? {
        position: "fixed",
        top: position.top,
        left: position.left,
        width: `min(${POPOVER_WIDTH}px, calc(100vw - ${VIEWPORT_PADDING * 2}px))`,
      }
    : {
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: `min(${POPOVER_WIDTH}px, calc(100vw - ${VIEWPORT_PADDING * 2}px))`,
      };

  return (
    <>
      {/* Invisible click-outside catcher — keeps page & table bright */}
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="false"
        aria-label={`Tooth ${toothFdi} procedures`}
        style={style}
        className="z-50 rounded-lg border border-border-strong bg-surface p-3 shadow-lg"
      >
        {/* Pointer arrow aimed at the clicked tooth */}
        {position ? (
          <span
            aria-hidden="true"
            style={{ left: position.arrowLeft }}
            className={`pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-border-strong bg-surface ${
              position.placedAbove
                ? "-bottom-[6px] border-b border-r"
                : "-top-[6px] border-l border-t"
            }`}
          />
        ) : null}

        <div className="mb-2 flex items-start justify-between gap-2 border-b border-border pb-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="clinical-num text-sm font-semibold text-ink-primary">
                Tooth {toothFdi}
              </span>
              <span className="rounded bg-muted-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                {getQuadrantLabel(toothFdi)}
              </span>
            </div>
            <p className="text-[11px] text-ink-muted">
              {items.length} {items.length === 1 ? "procedure" : "procedures"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tooth details"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-muted-surface hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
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
                className="flex items-start justify-between gap-2 rounded-md border border-border bg-muted-surface/50 px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1">
                    <StatusBadge code={codeUpper} />
                    <span className="text-[10px] font-medium text-ink-secondary">
                      V{item.visit_stage}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-medium text-ink-primary">
                    {label}
                  </p>
                  <p className="truncate text-[10px] text-ink-muted capitalize">
                    {item.surface} · {item.condition}
                  </p>
                </div>
                <span className="clinical-num shrink-0 text-xs font-semibold text-ink-primary">
                  {formatLkr(net)}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-secondary">
            Subtotal
          </span>
          <span className="clinical-num text-xs font-bold text-brand">
            {formatLkr(toothTotal)}
          </span>
        </div>
      </div>
    </>
  );
}
