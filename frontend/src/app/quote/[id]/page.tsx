"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { AddProcedureModal } from "@/components/AddProcedureModal";
import { AppShell } from "@/components/AppShell";
import { QuoteTable } from "@/components/QuoteTable";
import { ReadOnlyRoleBanner } from "@/components/ReadOnlyRoleBanner";
import { useRole } from "@/components/RoleProvider";
import { AllergyPill } from "@/components/StatusBadge";
import { useChairsideTimer } from "@/components/TimerProvider";
import { formatLkr, type QuoteLineItem } from "@/components/ToothPopover";
import { ToothVerificationStrip } from "@/components/ToothVerificationStrip";
import { approveQuote, fetchFees, fetchQuoteContext } from "@/lib/api";
import {
  CLINIC_CHAIRS,
  clearTimerStart,
  loadChartDraft,
  loadClinicSession,
  loadTimerStart,
} from "@/lib/clinicState";
import type { FeeScheduleItem, Patient, Quote } from "@/lib/types";

interface UndoState {
  item: QuoteLineItem;
  index: number;
}

export default function QuotePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isReceptionist } = useRole();
  const patientId = params?.id ?? "p_001";

  const [patient, setPatient] = useState<Patient | null>(null);
  const [clinicName, setClinicName] = useState<string>(CLINIC_CHAIRS[0].clinicName);
  const [chairLabel, setChairLabel] = useState<string>(CLINIC_CHAIRS[0].chairId);
  const [existingQuote, setExistingQuote] = useState<Quote | null>(null);
  const [fees, setFees] = useState<FeeScheduleItem[]>([]);
  const [items, setItems] = useState<QuoteLineItem[]>([]);

  const [clinicDiscount, setClinicDiscount] = useState<number>(0);
  const [installmentSplit, setInstallmentSplit] = useState<boolean>(true);

  const chairsideTimer = useChairsideTimer();
  const { syncPatient } = chairsideTimer;
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerStopped, setTimerStopped] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [approvedBanner, setApprovedBanner] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const savedSession = loadClinicSession();
    setClinicName(savedSession.clinicName);
    setChairLabel(savedSession.chairId);

    try {
      const [ctx, feeList] = await Promise.all([
        fetchQuoteContext(patientId),
        fetchFees(),
      ]);
      setPatient(ctx.patient);
      setExistingQuote(ctx.quote);
      setFees(feeList);

      // Prefer freshly charted M3 draft findings from sessionStorage when present
      const draft = loadChartDraft(patientId);
      const sourceFindings =
        draft && draft.findings.length > 0 ? draft.findings : ctx.findings;

      const mappedItems: QuoteLineItem[] = sourceFindings.map((f, idx) => ({
        ...f,
        lineId: f.id ?? `line_${idx}_${f.tooth_fdi}`,
        adjustment_lkr: 0,
      }));
      setItems(mappedItems);

      if (ctx.quote) {
        setClinicDiscount(Math.max(0, ctx.quote.adjustment_lkr));
        setInstallmentSplit(ctx.quote.installment_split);
      }

      syncPatient(patientId);
      const timerStart = loadTimerStart(patientId);
      if (timerStart) {
        setTimerSeconds(Math.max(0, Math.floor((Date.now() - timerStart) / 1000)));
        setTimerStopped(false);
      } else if (draft && draft.elapsedSeconds > 0 && draft.elapsedSeconds <= 1800) {
        setTimerSeconds(draft.elapsedSeconds);
        setTimerStopped(false);
      } else {
        setTimerSeconds(0);
        setTimerStopped(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load quote details. Ensure backend is running on port 8000."
      );
    } finally {
      setLoading(false);
    }
  }, [patientId, syncPatient]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sync elapsed seconds with global TimerProvider only when it belongs to this patient
  const sameTimerPatient =
    !chairsideTimer.patientId || chairsideTimer.patientId === patientId;
  const displayTimerSeconds =
    sameTimerPatient && chairsideTimer.elapsedSeconds !== null
      ? chairsideTimer.elapsedSeconds
      : timerSeconds;
  const displayTimerStopped =
    (sameTimerPatient && chairsideTimer.isStopped) || timerStopped;

  // Live chairside timer while dentist reviews/edits the quote (fallback when global timer idle)
  useEffect(() => {
    if (
      loading ||
      error ||
      displayTimerStopped ||
      chairsideTimer.isRunning
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [loading, error, displayTimerStopped, chairsideTimer.isRunning]);

  // Clean up pending Undo toast timer on unmount
  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const handleUpdateItem = (
    lineId: string,
    patch: Partial<QuoteLineItem>
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.lineId === lineId ? { ...item, ...patch } : item
      )
    );
  };

  const handleDeleteItem = (lineId: string) => {
    const idx = items.findIndex((i) => i.lineId === lineId);
    if (idx === -1) return;
    const target = items[idx];

    setItems((prev) => prev.filter((item) => item.lineId !== lineId));
    setUndoState({ item: target, index: idx });

    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoState(null);
      undoTimerRef.current = null;
    }, 5000);
  };

  const handleUndoDelete = () => {
    if (!undoState) return;
    const { item, index } = undoState;

    setItems((prev) => {
      const next = [...prev];
      const insertAt = Math.min(index, next.length);
      next.splice(insertAt, 0, item);
      return next;
    });

    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoState(null);
  };

  const handleAddProcedure = (newItem: QuoteLineItem) => {
    setItems((prev) => [...prev, newItem]);
  };

  const totals = useMemo(() => {
    let rawV1 = 0;
    let rawV2 = 0;
    let rawV3 = 0;
    let rowAdjustments = 0;
    let baseFeeTotal = 0;

    for (const item of items) {
      baseFeeTotal += item.fee_lkr;
      const clampedRowAdj = Math.min(item.fee_lkr, item.adjustment_lkr);
      rowAdjustments += clampedRowAdj;
      const net = Math.max(0, item.fee_lkr - clampedRowAdj);

      if (item.visit_stage === 1) rawV1 += net;
      else if (item.visit_stage === 2) rawV2 += net;
      else rawV3 += net;
    }

    const grossSubtotal = rawV1 + rawV2 + rawV3;
    const appliedDiscount = Math.min(grossSubtotal, Math.max(0, clinicDiscount));
    const totalEstimate = Math.max(0, grossSubtotal - appliedDiscount);

    // Deduct clinic discount from Visit 1 -> Visit 2 -> Visit 3 so visit1 + visit2 + visit3 === totalEstimate strictly
    let remainingDiscount = appliedDiscount;
    const v1Deduct = Math.min(rawV1, remainingDiscount);
    remainingDiscount -= v1Deduct;
    const v2Deduct = Math.min(rawV2, remainingDiscount);
    remainingDiscount -= v2Deduct;
    const v3Deduct = Math.min(rawV3, remainingDiscount);

    return {
      baseFeeTotal,
      rowAdjustments,
      grossSubtotal,
      appliedDiscount,
      totalEstimate,
      visit1: rawV1 - v1Deduct,
      visit2: rawV2 - v2Deduct,
      visit3: rawV3 - v3Deduct,
    };
  }, [items, clinicDiscount]);

  const handleApproveAndGenerate = async () => {
    if (isReceptionist || items.length === 0 || isApproving) return;

    setIsApproving(true);
    setApproveError(null);
    const finalSeconds =
      chairsideTimer.stop(displayTimerSeconds, patientId) ?? displayTimerSeconds;
    setTimerSeconds(finalSeconds);
    setTimerStopped(true);

    try {
      const approvedItems = items.map((item) => ({
        id: item.id,
        tooth_fdi: item.tooth_fdi,
        surface: item.surface,
        condition: item.condition,
        procedure_code: item.procedure_code,
        fee_lkr: Math.max(0, item.fee_lkr - item.adjustment_lkr),
        visit_stage: item.visit_stage,
        confidence: item.confidence,
        confirmed: true,
      }));

      const savedQuote = await approveQuote({
        patient_id: patientId,
        total_lkr: totals.totalEstimate,
        adjustment_lkr: totals.appliedDiscount + totals.rowAdjustments,
        installment_split: installmentSplit,
        visit1_lkr: totals.visit1,
        visit2_lkr: totals.visit2,
        visit3_lkr: totals.visit3,
        is_locked: true,
        elapsed_seconds: finalSeconds,
        items: approvedItems,
      });

      // Mirror the approved snapshot in sessionStorage as an instant M4 -> M5 offline bridge
      try {
        window.sessionStorage.setItem(
          `dentflow_quote_${patientId}`,
          JSON.stringify({ quote: savedQuote, findings: approvedItems })
        );
      } catch {
        // Ignore storage quota / privacy mode errors
      }

      clearTimerStart(patientId);
      setApprovedBanner(
        `Quote locked in ${finalSeconds}s — Opening Patient Pass...`
      );
      window.setTimeout(() => {
        router.push(`/handout/${patientId}`);
      }, 700);
    } catch (err) {
      setTimerStopped(false);
      chairsideTimer.resume();
      setApproveError(
        err instanceof Error ? err.message : "Failed to approve quote."
      );
      setIsApproving(false);
    }
  };

  const langBadge =
    patient?.preferred_lang === "si"
      ? "EN / SI"
      : patient?.preferred_lang === "ta"
        ? "EN / TA"
        : "EN";

  return (
    <AppShell
      clinicName={clinicName}
      patientId={patientId}
      chairLabel={patient?.chair_id ?? chairLabel}
      timerSeconds={displayTimerSeconds}
      timerStopped={displayTimerStopped}
    >
      <div className="space-y-5 pb-20">
        {/* Top Context Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-ink-primary">
                Review &amp; Itemized Treatment Quote
              </h1>
              {existingQuote?.is_locked ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-clinical-scl-border bg-clinical-scl-bg px-2.5 py-0.5 text-xs font-medium text-clinical-scl-text">
                  <Lock className="h-3 w-3" />
                  Previous Snapshot Locked
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Verify FDI teeth, stage multi-visit procedures, and finalize itemized LKR fees.
            </p>
          </div>

          {patient ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 shadow-sm">
              <div>
                <p className="text-sm font-semibold text-ink-primary">
                  {patient.full_name}
                </p>
                <p className="clinical-num text-xs text-ink-muted">
                  ID: {patient.id} · {langBadge}
                </p>
              </div>
              <AllergyPill note={patient.allergy_note} />
            </div>
          ) : null}
        </div>

        {/* Receptionist read-only guard */}
        {isReceptionist ? <ReadOnlyRoleBanner patientId={patientId} /> : null}

        {loading ? (
          <div className="rounded-xl border border-border bg-surface p-10 text-center text-sm text-ink-secondary">
            Loading treatment quote for {patientId}...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-clinical-car-border bg-clinical-car-bg p-6">
            <p className="text-sm font-semibold text-clinical-car-text">
              {error}
            </p>
            <button
              type="button"
              onClick={loadData}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-semibold text-ink-primary shadow-sm hover:bg-muted-surface"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* M4.1 & M4.2: 32-Tooth Verification Strip + Popover */}
            <ToothVerificationStrip items={items} fees={fees} />

            {/* M4.3 & M4.5: Itemized Multi-Visit Plan Table */}
            <QuoteTable
              items={items}
              fees={fees}
              disabled={isReceptionist || isApproving}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              onOpenAddModal={() => {
                if (!isReceptionist) setIsAddModalOpen(true);
              }}
            />

            {/* M4.4: Pay-Per-Visit Installment Split + Dark Summary Card */}
            <div className="grid gap-5 lg:grid-cols-12">
              <section className="rounded-xl border border-border bg-surface p-4 shadow-sm lg:col-span-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-ink-primary">
                      Pay-Per-Visit Installment Split
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Show exact Visit 1, Visit 2, and Visit 3 LKR subtotals for patient clarity.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={installmentSplit}
                    aria-label="Toggle pay-per-visit installment split"
                    disabled={isReceptionist || isApproving}
                    onClick={() => setInstallmentSplit((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
                      installmentSplit ? "bg-brand" : "bg-border-strong"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        installmentSplit ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {installmentSplit ? (
                  <>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border-2 border-brand/40 bg-brand-soft/40 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">
                          Visit 1 (Today)
                        </p>
                        <p className="clinical-num mt-1 text-lg font-bold text-ink-primary">
                          {formatLkr(totals.visit1)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-secondary">
                          Due at today&apos;s chairside session
                        </p>
                      </div>

                      <div className="rounded-lg border border-border bg-muted-surface/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                          Visit 2 (Next Week)
                        </p>
                        <p className="clinical-num mt-1 text-lg font-bold text-ink-primary">
                          {formatLkr(totals.visit2)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          Review / build-up stage
                        </p>
                      </div>

                      <div className="rounded-lg border border-border bg-muted-surface/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                          Visit 3 (Final)
                        </p>
                        <p className="clinical-num mt-1 text-lg font-bold text-ink-primary">
                          {formatLkr(totals.visit3)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          Final restoration / crown
                        </p>
                      </div>
                    </div>

                    {/* Paid Today vs Remaining Balance visual bar */}
                    {(() => {
                      const remaining = totals.visit2 + totals.visit3;
                      const pctToday =
                        totals.totalEstimate > 0
                          ? Math.round((totals.visit1 / totals.totalEstimate) * 100)
                          : 0;
                      const pctRemaining = Math.max(0, 100 - pctToday);
                      return (
                        <div className="mt-4 rounded-lg border border-border bg-muted-surface/35 p-3">
                          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="clinical-num font-medium text-brand">
                              Due Today: {formatLkr(totals.visit1)} ({pctToday}%)
                            </span>
                            <span className="clinical-num font-medium text-ink-secondary">
                              Remaining (Visits 2–3): {formatLkr(remaining)} ({pctRemaining}%)
                            </span>
                          </div>
                          <div
                            role="progressbar"
                            aria-label="Portion of treatment plan due today"
                            aria-valuenow={pctToday}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="flex h-2.5 w-full overflow-hidden rounded-full bg-border"
                          >
                            <div
                              style={{ width: `${pctToday}%` }}
                              className="h-full bg-brand transition-all duration-300"
                            />
                            <div
                              style={{ width: `${pctRemaining}%` }}
                              className="h-full bg-amber-300/80 transition-all duration-300"
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <div className="mt-4 rounded-lg border border-dashed border-border bg-muted-surface/30 p-4 text-xs text-ink-muted">
                    Installment split is hidden. Patient handout will show the combined single total estimate.
                  </div>
                )}
              </section>

              {/* Dark Total Plan Estimate Card */}
              <section className="flex flex-col justify-between rounded-xl bg-slate-900 p-5 text-white shadow-md lg:col-span-5">
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Gross Subtotal</span>
                    <span className="clinical-num font-medium">
                      {formatLkr(totals.baseFeeTotal)}
                    </span>
                  </div>

                  {totals.rowAdjustments > 0 ? (
                    <div className="flex items-center justify-between text-emerald-300">
                      <span>Row Adjustments</span>
                      <span className="clinical-num font-medium">
                        - {formatLkr(totals.rowAdjustments)}
                      </span>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-3 text-slate-300">
                    <label
                      htmlFor="clinic-discount"
                      title="Extra overall discount subtracted from the entire treatment plan total (LKR)"
                      className="text-sm"
                    >
                      Clinic Discount (LKR)
                    </label>
                    <input
                      id="clinic-discount"
                      type="number"
                      min={0}
                      step={100}
                      placeholder="0"
                      title="Extra overall discount subtracted from the entire treatment plan total (LKR)"
                      disabled={isReceptionist || isApproving}
                      value={clinicDiscount === 0 ? "" : clinicDiscount}
                      onChange={(e) =>
                        setClinicDiscount(
                          Math.max(
                            0,
                            Number.parseInt(e.target.value || "0", 10) || 0
                          )
                        )
                      }
                      className="clinical-num h-8 w-28 rounded-md border border-slate-700 bg-slate-800 px-2.5 text-right text-sm font-medium text-white placeholder:text-slate-500 focus:border-teal-400 focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-700 pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Plan Estimate
                  </p>
                  <p className="clinical-num mt-0.5 text-2xl font-bold text-white">
                    {formatLkr(totals.totalEstimate)}
                  </p>
                </div>
              </section>
            </div>

            {approveError ? (
              <div
                role="alert"
                className="rounded-lg border border-clinical-car-border bg-clinical-car-bg px-4 py-2.5 text-sm font-medium text-clinical-car-text"
              >
                {approveError}
              </div>
            ) : null}

            {approvedBanner ? (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-clinical-scl-border bg-clinical-scl-bg px-4 py-2.5 text-sm font-semibold text-clinical-scl-text"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{approvedBanner}</span>
              </div>
            ) : null}

            {/* Bottom Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <Link
                href={`/chart/${patientId}`}
                prefetch={true}
                className="inline-flex min-h-touch items-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition-all hover:bg-muted-surface hover:text-ink-primary active:scale-[0.98]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Voice Chart
              </Link>

              <button
                type="button"
                disabled={isReceptionist || items.length === 0 || isApproving}
                onClick={handleApproveAndGenerate}
                className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                {isApproving ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                {isApproving
                  ? "Locking Quote..."
                  : "Approve & Generate Patient Pass"}
              </button>
            </div>
          </>
        )}
      </div>

      {/* M4.5: + Add Procedure Modal */}
      <AddProcedureModal
        isOpen={isAddModalOpen}
        fees={fees}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddProcedure}
      />

      {/* M4.5: Reversible 5-second Undo Toast */}
      {undoState ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl"
        >
          <span>
            Removed{" "}
            <strong className="font-semibold">
              {undoState.item.procedure_code}
            </strong>{" "}
            (Tooth {undoState.item.tooth_fdi})
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 rounded-md bg-teal-500/20 px-2.5 py-1 text-xs font-semibold text-teal-300 transition-colors hover:bg-teal-500/30"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Undo
          </button>
        </div>
      ) : null}
    </AppShell>
  );
}
