"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  VALID_FDI_TEETH,
  type FeeScheduleItem,
  type VisitStage,
} from "@/lib/types";
import { formatLkr, type QuoteLineItem } from "./ToothPopover";

interface AddProcedureModalProps {
  isOpen: boolean;
  fees: FeeScheduleItem[];
  onClose: () => void;
  onAdd: (item: QuoteLineItem) => void;
}

const SURFACES = ["occlusal", "distal", "mesial", "buccal", "lingual", "full"];

export function AddProcedureModal({
  isOpen,
  fees,
  onClose,
  onAdd,
}: AddProcedureModalProps) {
  const [toothFdi, setToothFdi] = useState<number>(16);
  const [procedureCode, setProcedureCode] = useState<string>("");
  const [surface, setSurface] = useState<string>("occlusal");
  const [condition, setCondition] = useState<string>("clinical finding");
  const [visitStage, setVisitStage] = useState<VisitStage>(1);
  const [feeLkr, setFeeLkr] = useState<number>(0);

  useEffect(() => {
    if (!isOpen) return;
    const first = fees[0];
    if (first) {
      setProcedureCode(first.code);
      setFeeLkr(first.default_fee_lkr);
      setVisitStage(first.default_visit_stage);
    }
  }, [isOpen, fees]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleProcedureChange = (code: string) => {
    setProcedureCode(code);
    const match = fees.find((f) => f.code === code);
    if (match) {
      setFeeLkr(match.default_fee_lkr);
      setVisitStage(match.default_visit_stage);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!procedureCode) return;

    onAdd({
      lineId: `added_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tooth_fdi: toothFdi,
      surface,
      condition: condition.trim() || "clinical finding",
      procedure_code: procedureCode,
      fee_lkr: Math.max(0, feeLkr),
      visit_stage: visitStage,
      confidence: 1.0,
      confirmed: true,
      adjustment_lkr: 0,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-proc-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2
              id="add-proc-title"
              className="text-base font-semibold text-ink-primary"
            >
              Add Procedure from Fee Schedule
            </h2>
            <p className="text-xs text-ink-muted">
              Select an FDI tooth (11–48) and clinic procedure.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add procedure modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-muted-surface hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="add-tooth-fdi"
                className="mb-1 block text-xs font-semibold text-ink-secondary"
              >
                Tooth (FDI)
              </label>
              <select
                id="add-tooth-fdi"
                value={toothFdi}
                onChange={(e) => setToothFdi(Number(e.target.value))}
                className="clinical-num h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm font-medium text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {VALID_FDI_TEETH.map((fdi) => (
                  <option key={fdi} value={fdi}>
                    Tooth {fdi}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="add-surface"
                className="mb-1 block text-xs font-semibold text-ink-secondary"
              >
                Surface
              </label>
              <select
                id="add-surface"
                value={surface}
                onChange={(e) => setSurface(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm capitalize text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {SURFACES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="add-procedure"
              className="mb-1 block text-xs font-semibold text-ink-secondary"
            >
              Procedure (Clinic Fee Schedule)
            </label>
            <select
              id="add-procedure"
              value={procedureCode}
              onChange={(e) => handleProcedureChange(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              {fees.map((fee) => (
                <option key={fee.code} value={fee.code}>
                  {fee.code} — {fee.name_en} ({formatLkr(fee.default_fee_lkr)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="add-visit-stage"
                className="mb-1 block text-xs font-semibold text-ink-secondary"
              >
                Visit Stage
              </label>
              <select
                id="add-visit-stage"
                value={visitStage}
                onChange={(e) =>
                  setVisitStage(Number(e.target.value) as VisitStage)
                }
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                <option value={1}>Visit 1 (Today)</option>
                <option value={2}>Visit 2 (Next Week)</option>
                <option value={3}>Visit 3 (Final)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="add-fee-lkr"
                className="mb-1 block text-xs font-semibold text-ink-secondary"
              >
                Fee (LKR)
              </label>
              <input
                id="add-fee-lkr"
                type="number"
                min={0}
                step={100}
                value={feeLkr}
                onChange={(e) =>
                  setFeeLkr(
                    Math.max(0, Number.parseInt(e.target.value || "0", 10) || 0)
                  )
                }
                className="clinical-num h-10 w-full rounded-lg border border-border bg-surface px-3 text-right text-sm font-semibold text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="add-condition"
              className="mb-1 block text-xs font-semibold text-ink-secondary"
            >
              Clinical Note / Condition
            </label>
            <input
              id="add-condition"
              type="text"
              maxLength={120}
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              placeholder="e.g., deep distal caries"
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink-secondary hover:bg-muted-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <Plus className="h-4 w-4" />
              Add to Quote
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
