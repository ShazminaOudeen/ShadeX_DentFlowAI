"use client";

import { Info, Plus, Trash2 } from "lucide-react";
import {
  PROCEDURE_LABELS_EN,
  type FeeScheduleItem,
  type VisitStage,
} from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { formatLkr, type QuoteLineItem } from "./ToothPopover";

interface QuoteTableProps {
  items: QuoteLineItem[];
  fees: FeeScheduleItem[];
  disabled?: boolean;
  onUpdateItem: (lineId: string, patch: Partial<QuoteLineItem>) => void;
  onDeleteItem: (lineId: string) => void;
  onOpenAddModal: () => void;
}

const VISIT_OPTIONS: { value: VisitStage; label: string }[] = [
  { value: 1, label: "Visit 1: Today (Prep & Relief)" },
  { value: 2, label: "Visit 2: Next Week (Review)" },
  { value: 3, label: "Visit 3: Final Restoration" },
];

function getQuadrantShort(fdi: number): string {
  const q = Math.floor(fdi / 10);
  const pos = fdi % 10;
  if (q === 1) return `UR${pos}`;
  if (q === 2) return `UL${pos}`;
  if (q === 3) return `LL${pos}`;
  if (q === 4) return `LR${pos}`;
  return `FDI ${fdi}`;
}

export function QuoteTable({
  items,
  fees,
  disabled = false,
  onUpdateItem,
  onDeleteItem,
  onOpenAddModal,
}: QuoteTableProps) {
  const feeMap = new Map(fees.map((f) => [f.code.toUpperCase(), f]));

  return (
    <section className="rounded-xl border border-border bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-ink-primary">
            Itemized Multi-Visit Plan
          </h2>
          <p className="text-xs text-ink-muted">
            Adjust LKR fees, row discounts, or visit staging before locking the patient pass.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddModal}
          disabled={disabled}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-brand/30 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Procedure
        </button>
      </div>

      {items.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <p className="text-sm font-medium text-ink-secondary">
            No procedures in this quote yet.
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Click &ldquo;+ Add Procedure&rdquo; to add a treatment from the clinic fee schedule.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted-surface/50 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-2.5">Tooth</th>
                <th className="px-3 py-2.5">Diagnosis / Code</th>
                <th className="px-3 py-2.5">Procedure</th>
                <th className="px-3 py-2.5">Visit Stage</th>
                <th className="px-3 py-2.5">Fee (LKR)</th>
                <th className="px-3 py-2.5">
                  <span
                    className="inline-flex items-center gap-1"
                    title="Per-row discount subtracted from this procedure's fee (LKR)"
                  >
                    <span>Adj. (LKR)</span>
                    <Info className="h-3 w-3 shrink-0 text-ink-muted" aria-hidden="true" />
                  </span>
                </th>
                <th className="px-3 py-2.5 text-right">Net</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => {
                const codeUpper = item.procedure_code.toUpperCase();
                const feeInfo = feeMap.get(codeUpper);
                const plainLabel =
                  feeInfo?.name_en ??
                  PROCEDURE_LABELS_EN[
                    codeUpper as keyof typeof PROCEDURE_LABELS_EN
                  ] ??
                  item.procedure_code;
                const rowNet = Math.max(0, item.fee_lkr - item.adjustment_lkr);

                return (
                  <tr
                    key={item.lineId}
                    className="transition-colors hover:bg-muted-surface/30"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="clinical-num font-semibold text-ink-primary">
                        {item.tooth_fdi}
                      </span>{" "}
                      <span className="text-xs text-ink-muted">
                        ({getQuadrantShort(item.tooth_fdi)})
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <StatusBadge code={codeUpper} />
                      <p className="mt-1 text-xs capitalize text-ink-muted">
                        {item.surface} · {item.condition}
                      </p>
                    </td>

                    <td className="px-3 py-3 font-medium text-ink-primary">
                      {plainLabel}
                    </td>

                    <td className="px-3 py-3">
                      <select
                        aria-label={`Visit stage for tooth ${item.tooth_fdi} ${plainLabel}`}
                        value={item.visit_stage}
                        disabled={disabled}
                        onChange={(e) =>
                          onUpdateItem(item.lineId, {
                            visit_stage: Number(e.target.value) as VisitStage,
                          })
                        }
                        className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-muted-surface"
                      >
                        {VISIT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        disabled={disabled}
                        aria-label={`Fee in LKR for tooth ${item.tooth_fdi} ${plainLabel}`}
                        value={item.fee_lkr}
                        onChange={(e) => {
                          const parsed = Math.max(
                            0,
                            Number.parseInt(e.target.value || "0", 10) || 0
                          );
                          onUpdateItem(item.lineId, { fee_lkr: parsed });
                        }}
                        className="clinical-num h-9 w-28 rounded-md border border-border bg-surface px-2.5 text-right text-sm font-medium text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-muted-surface"
                      />
                    </td>

                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        placeholder="Disc. LKR"
                        title="Per-row discount subtracted from this procedure's fee (e.g., 500 lowers this row by LKR 500)"
                        disabled={disabled}
                        aria-label={`Discount adjustment in LKR for tooth ${item.tooth_fdi} ${plainLabel}`}
                        value={item.adjustment_lkr === 0 ? "" : item.adjustment_lkr}
                        onChange={(e) => {
                          const parsed = Math.max(
                            0,
                            Number.parseInt(e.target.value || "0", 10) || 0
                          );
                          onUpdateItem(item.lineId, { adjustment_lkr: parsed });
                        }}
                        className="clinical-num h-9 w-24 rounded-md border border-clinical-scl-border bg-clinical-scl-bg/40 px-2.5 text-right text-sm font-medium text-clinical-scl-text placeholder:text-[11px] placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:opacity-60"
                      />
                    </td>

                    <td className="clinical-num px-3 py-3 text-right font-semibold text-ink-primary whitespace-nowrap">
                      {formatLkr(rowNet)}
                    </td>

                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onDeleteItem(item.lineId)}
                        aria-label={`Delete ${plainLabel} on tooth ${item.tooth_fdi}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-clinical-car-bg hover:text-clinical-car-text disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical-car-border"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
