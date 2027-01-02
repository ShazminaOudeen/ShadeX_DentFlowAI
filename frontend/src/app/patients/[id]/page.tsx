"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  GitCompareArrows,
  Lock,
  Mic,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useRole } from "@/components/RoleProvider";
import { AllergyPill, StatusBadge } from "@/components/StatusBadge";
import {
  fetchPatientHistory,
  formatLangBadge,
  formatLkr,
  type PatientHistoryResponse,
} from "@/lib/api";
import { CLINIC_CHAIRS, loadClinicSession } from "@/lib/clinicState";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Date unavailable";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function addDaysLabel(iso: string | null | undefined, days: number): string {
  const base = iso ? new Date(iso) : new Date();
  const safe = Number.isNaN(base.getTime()) ? new Date() : base;
  safe.setDate(safe.getDate() + days);
  return `${safe.getDate()} ${MONTHS[safe.getMonth()]} ${safe.getFullYear()}`;
}

export default function PatientHistoryPage() {
  const params = useParams<{ id: string }>();
  const patientId = params?.id ?? "p_001";
  const { isReceptionist } = useRole();

  const [clinicName, setClinicName] = useState(CLINIC_CHAIRS[0].clinicName);
  const [chairLabel, setChairLabel] = useState(CLINIC_CHAIRS[0].chairId);
  const [history, setHistory] = useState<PatientHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [compareLeftQuoteId, setCompareLeftQuoteId] = useState<string>("");
  const [compareRightQuoteId, setCompareRightQuoteId] = useState<string>("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPatientHistory(patientId);
      setHistory(data);
      if (data.quotes.length >= 2) {
        const newest = data.quotes[0];
        const distinctOlder =
          data.quotes.find(
            (q) => q.id !== newest.id && q.total_lkr !== newest.total_lkr
          ) ?? data.quotes[1];
        setCompareLeftQuoteId(newest.id);
        setCompareRightQuoteId(distinctOlder.id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load patient records. Ensure backend API is running."
      );
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    const saved = loadClinicSession();
    setClinicName(saved.clinicName);
    setChairLabel(saved.chairId);
    void loadHistory();
  }, [loadHistory]);

  const latestConsultation = history?.consultations[0] ?? null;
  const previousConsultation = history?.consultations[1] ?? null;
  const latestQuote = history?.quotes[0] ?? null;
  const previousQuote = history?.quotes[1] ?? null;
  const latestFollowUp = history?.follow_ups[history.follow_ups.length - 1] ?? null;

  const canCompare = Boolean(
    (latestConsultation && previousConsultation) || (latestQuote && previousQuote)
  );

  // Build Visit 1 -> Visit 2 -> Visit 3 timeline entries honestly from latest consultation + follow-up status
  const timelineStages = useMemo(() => {
    const findings = latestConsultation?.findings ?? [];
    const baseDate = latestQuote?.approved_at ?? latestConsultation?.created_at;
    const fuStatus = latestFollowUp?.status ?? "advised";

    return ([1, 2, 3] as const)
      .map((stage) => {
        const stageFindings = findings.filter((f) => f.visit_stage === stage);
        if (stageFindings.length === 0) return null;
        const subtotal = stageFindings.reduce((s, f) => s + (f.fee_lkr || 0), 0);
        const completed =
          stage === 1
            ? Boolean(latestQuote?.is_locked)
            : fuStatus === "completed";
        const dateLabel =
          stage === 1
            ? formatDate(baseDate)
            : stage === 2
              ? addDaysLabel(baseDate, 7)
              : addDaysLabel(baseDate, 14);
        return {
          stage,
          title:
            stage === 1
              ? "Visit 1 (Chairside)"
              : stage === 2
                ? "Visit 2 (Review / Build-Up)"
                : "Visit 3 (Final Restoration)",
          dateLabel,
          subtotal,
          findings: stageFindings,
          status: completed ? "completed" : fuStatus === "scheduled" && stage > 1 ? "scheduled" : "pending",
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [latestConsultation, latestQuote, latestFollowUp]);

  const findConsultationForQuote = useCallback(
    (quoteId: string) => {
      const quotes = history?.quotes ?? [];
      const consultations = history?.consultations ?? [];
      const quote = quotes.find((q) => q.id === quoteId);
      if (!quote || consultations.length === 0) return null;

      const quoteTs = quote.approved_at ? new Date(quote.approved_at).getTime() : NaN;
      if (Number.isFinite(quoteTs)) {
        let best = consultations[0];
        let bestDiff = Infinity;
        for (const c of consultations) {
          const cTs = new Date(c.created_at).getTime();
          if (!Number.isFinite(cTs)) continue;
          const diff = Math.abs(cTs - quoteTs);
          if (diff < bestDiff) {
            bestDiff = diff;
            best = c;
          }
        }
        if (bestDiff <= 10_000) return best;
      }

      const expectedGross = quote.total_lkr + quote.adjustment_lkr;
      const byTotal = consultations.find(
        (c) => c.findings.reduce((s, f) => s + (f.fee_lkr || 0), 0) === expectedGross
      );
      return byTotal ?? consultations[0];
    },
    [history]
  );

  const compareDiff = useMemo(() => {
    const quotes = history?.quotes ?? [];
    const leftQuote = quotes.find((q) => q.id === compareLeftQuoteId) ?? latestQuote;
    const rightQuote = quotes.find((q) => q.id === compareRightQuoteId) ?? previousQuote;
    const leftCons = leftQuote ? findConsultationForQuote(leftQuote.id) : latestConsultation;
    const rightCons = rightQuote ? findConsultationForQuote(rightQuote.id) : previousConsultation;

    const leftFindings = leftCons?.findings ?? [];
    const rightFindings = rightCons?.findings ?? [];

    const keyOf = (f: { tooth_fdi: number; procedure_code: string }) =>
      `${f.tooth_fdi}:${f.procedure_code.toUpperCase()}`;
    const prevMap = new Map(rightFindings.map((f) => [keyOf(f), f]));
    const currMap = new Map(leftFindings.map((f) => [keyOf(f), f]));

    const added = leftFindings.filter((f) => !prevMap.has(keyOf(f)));
    const removed = rightFindings.filter((f) => !currMap.has(keyOf(f)));
    const feeChanged = leftFindings
      .map((f) => {
        const old = prevMap.get(keyOf(f));
        if (!old || old.fee_lkr === f.fee_lkr) return null;
        return { tooth_fdi: f.tooth_fdi, procedure_code: f.procedure_code, oldFee: old.fee_lkr, newFee: f.fee_lkr };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const quoteDelta =
      leftQuote && rightQuote ? leftQuote.total_lkr - rightQuote.total_lkr : null;

    return { leftQuote, rightQuote, added, removed, feeChanged, quoteDelta };
  }, [
    history,
    compareLeftQuoteId,
    compareRightQuoteId,
    findConsultationForQuote,
    latestQuote,
    previousQuote,
    latestConsultation,
    previousConsultation,
  ]);

  const completedCount = timelineStages.filter((s) => s.status === "completed").reduce((sum, s) => sum + s.findings.length, 0);
  const pendingCount = timelineStages.filter((s) => s.status !== "completed").reduce((sum, s) => sum + s.findings.length, 0);

  return (
    <AppShell
      clinicName={clinicName}
      chairLabel={history?.patient.chair_id ?? chairLabel}
      patientId={patientId}
    >
      <div className="space-y-5">
        {/* Top strip */}
        <div className="clinical-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/queue"
              prefetch={true}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-ink-secondary transition-all hover:bg-muted-surface hover:text-ink-primary active:scale-[0.98]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Queue</span>
            </Link>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-ink-primary sm:text-xl">
                  {history?.patient.full_name ?? "Patient Records"}
                </h1>
                <span className="clinical-num text-xs text-ink-muted">
                  {patientId}
                </span>
                {history?.patient ? (
                  <span className="rounded-md border border-border bg-muted-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                    {formatLangBadge(history.patient.preferred_lang)}
                  </span>
                ) : null}
                <AllergyPill note={history?.patient.allergy_note} />
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Visit history, locked quotes &amp; treatment progress
                {history?.patient.phone ? ` · +${history.patient.phone}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canCompare ? (
              <button
                type="button"
                onClick={() => setShowCompare((v) => !v)}
                className={`btn-secondary h-10 px-3 text-xs transition-all active:scale-[0.98] ${
                  showCompare ? "border-brand bg-brand-soft text-brand" : ""
                }`}
              >
                <GitCompareArrows className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Compare with Previous Visit</span>
              </button>
            ) : null}

            <Link
              href={`/handout/${patientId}`}
              prefetch={true}
              className="btn-secondary h-10 px-3 text-xs transition-all active:scale-[0.98]"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>View Handout</span>
            </Link>

            {!isReceptionist ? (
              <Link
                href={`/chart/${patientId}`}
                prefetch={true}
                className="btn-primary h-10 px-3.5 text-xs transition-all active:scale-[0.98]"
              >
                <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>New Voice Chart</span>
              </Link>
            ) : null}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="clinical-card h-24 animate-pulse bg-muted-surface/60" />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-3 rounded-lg border border-clinical-car-border bg-clinical-car-bg p-5 text-sm text-clinical-car-text sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadHistory()}
              className="btn-secondary border-clinical-car-border text-clinical-car-text"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <>
            {/* KPI summary */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="clinical-card p-4">
                <span className="text-xs font-medium text-ink-secondary">
                  Recorded Consultations
                </span>
                <p className="clinical-num mt-1.5 text-2xl font-bold text-ink-primary">
                  {history?.consultations.length ?? 0}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {history?.quotes.length ?? 0} locked quote snapshot
                  {(history?.quotes.length ?? 0) === 1 ? "" : "s"}
                </p>
              </div>

              <div className="clinical-card p-4">
                <span className="text-xs font-medium text-ink-secondary">
                  Completed vs. Pending Procedures
                </span>
                <p className="clinical-num mt-1.5 text-2xl font-bold text-ink-primary">
                  {completedCount}{" "}
                  <span className="text-sm font-medium text-ink-muted">
                    done · {pendingCount} pending
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Based on latest locked plan &amp; follow-up status
                </p>
              </div>

              <div className="clinical-card p-4">
                <span className="text-xs font-medium text-ink-secondary">
                  Latest Approved Plan
                </span>
                <p className="clinical-num mt-1.5 text-2xl font-bold text-brand">
                  {latestQuote ? formatLkr(latestQuote.total_lkr) : "—"}
                </p>
                <p className="clinical-num mt-0.5 text-xs text-ink-muted">
                  {latestQuote?.approved_at
                    ? `Approved ${formatDate(latestQuote.approved_at)}`
                    : "No locked quote yet"}
                </p>
              </div>
            </section>

            {/* Compare with previous visit panel */}
            {showCompare && canCompare ? (
              <section className="rounded-xl border border-brand/30 bg-brand-soft/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-brand">
                    <GitCompareArrows className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Compare Visits</span>
                  </div>
                  {compareDiff.quoteDelta !== null ? (
                    <span
                      className={`clinical-num rounded-md border px-2 py-0.5 text-xs font-semibold ${
                        compareDiff.quoteDelta === 0
                          ? "border-border bg-surface text-ink-secondary"
                          : compareDiff.quoteDelta > 0
                            ? "border-clinical-rct-border bg-clinical-rct-bg text-clinical-rct-text"
                            : "border-clinical-scl-border bg-clinical-scl-bg text-clinical-scl-text"
                      }`}
                    >
                      {compareDiff.quoteDelta > 0 ? "+" : ""}
                      {formatLkr(compareDiff.quoteDelta)} total change
                    </span>
                  ) : null}
                </div>

                {/* Pick any two quotes to compare */}
                {(history?.quotes.length ?? 0) >= 2 ? (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="text-[11px] font-medium text-ink-secondary">
                      Newer / Selected Snapshot
                      <select
                        value={compareLeftQuoteId}
                        onChange={(e) => setCompareLeftQuoteId(e.target.value)}
                        className="mt-1 h-9 w-full rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink-primary"
                      >
                        {history?.quotes.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.id.toUpperCase()} · {formatDate(q.approved_at)} · {formatLkr(q.total_lkr)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-[11px] font-medium text-ink-secondary">
                      Compare Against
                      <select
                        value={compareRightQuoteId}
                        onChange={(e) => setCompareRightQuoteId(e.target.value)}
                        className="mt-1 h-9 w-full rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink-primary"
                      >
                        {history?.quotes.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.id.toUpperCase()} · {formatDate(q.approved_at)} · {formatLkr(q.total_lkr)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : null}

                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-border bg-surface p-3 text-xs">
                    <p className="font-semibold text-ink-primary">
                      Added Procedures ({compareDiff.added.length})
                    </p>
                    {compareDiff.added.length === 0 ? (
                      <p className="mt-1 text-ink-muted">No new procedures added.</p>
                    ) : (
                      <ul className="mt-1.5 space-y-1">
                        {compareDiff.added.map((f, i) => (
                          <li key={i} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5">
                              <span className="clinical-num font-semibold">T{f.tooth_fdi}</span>
                              <StatusBadge code={f.procedure_code} />
                            </span>
                            <span className="clinical-num font-medium">{formatLkr(f.fee_lkr)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-lg border border-border bg-surface p-3 text-xs">
                    <p className="font-semibold text-ink-primary">
                      Removed ({compareDiff.removed.length})
                    </p>
                    {compareDiff.removed.length === 0 ? (
                      <p className="mt-1 text-ink-muted">No procedures removed.</p>
                    ) : (
                      <ul className="mt-1.5 space-y-1">
                        {compareDiff.removed.map((f, i) => (
                          <li key={i} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5">
                              <span className="clinical-num font-semibold">T{f.tooth_fdi}</span>
                              <StatusBadge code={f.procedure_code} />
                            </span>
                            <span className="clinical-num font-medium text-ink-muted line-through">
                              {formatLkr(f.fee_lkr)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {compareDiff.feeChanged.length > 0 ? (
                  <div className="mt-3 rounded-lg border border-border bg-surface p-3 text-xs">
                    <p className="font-semibold text-ink-primary">
                      Fee Changes ({compareDiff.feeChanged.length})
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {compareDiff.feeChanged.map((c, i) => (
                        <li key={i} className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5">
                            <span className="clinical-num font-semibold">T{c.tooth_fdi}</span>
                            <StatusBadge code={c.procedure_code} />
                          </span>
                          <span className="clinical-num">
                            <span className="text-ink-muted line-through">{formatLkr(c.oldFee)}</span>
                            {" → "}
                            <span className="font-semibold text-ink-primary">{formatLkr(c.newFee)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            ) : null}

            {/* Main 2-column layout: Timeline + Locked Quotes */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Visit Timeline */}
              <section className="clinical-card p-5 lg:col-span-7">
                <h2 className="text-sm font-semibold text-ink-primary">
                  Treatment Visit Timeline
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Staged progress across completed and upcoming visits.
                </p>

                {timelineStages.length === 0 ? (
                  <p className="mt-6 rounded-lg border border-dashed border-border p-6 text-center text-xs text-ink-muted">
                    No charted visits recorded for this patient yet.
                  </p>
                ) : (
                  <ol className="mt-4 space-y-3 border-l-2 border-border pl-4">
                    {timelineStages.map((entry) => {
                      const done = entry.status === "completed";
                      const scheduled = entry.status === "scheduled";
                      return (
                        <li key={entry.stage} className="relative">
                          <span
                            className={`absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 bg-surface ${
                              done
                                ? "border-clinical-scl-text text-clinical-scl-text"
                                : scheduled
                                  ? "border-brand text-brand"
                                  : "border-clinical-rct-text text-clinical-rct-text"
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            ) : scheduled ? (
                              <CalendarClock className="h-2.5 w-2.5" aria-hidden="true" />
                            ) : (
                              <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                            )}
                          </span>

                          <div className="rounded-lg border border-border bg-muted-surface/35 p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="clinical-num text-xs font-medium text-ink-muted">
                                  {entry.dateLabel}
                                </p>
                                <h3 className="text-sm font-semibold text-ink-primary">
                                  {entry.title}
                                </h3>
                              </div>

                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                    done
                                      ? "border-clinical-scl-border bg-clinical-scl-bg text-clinical-scl-text"
                                      : scheduled
                                        ? "border-brand/30 bg-brand-soft text-brand"
                                        : "border-clinical-rct-border bg-clinical-rct-bg text-clinical-rct-text"
                                  }`}
                                >
                                  {entry.status}
                                </span>
                                <span className="clinical-num text-xs font-bold text-ink-primary">
                                  {formatLkr(entry.subtotal)}
                                </span>
                              </div>
                            </div>

                            <ul className="mt-2.5 flex flex-wrap gap-1.5">
                              {entry.findings.map((f, idx) => (
                                <li
                                  key={`${entry.stage}_${f.tooth_fdi}_${idx}`}
                                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs"
                                >
                                  <span className="clinical-num font-semibold text-ink-primary">
                                    T{f.tooth_fdi}
                                  </span>
                                  <StatusBadge code={f.procedure_code} />
                                </li>
                              ))}
                            </ul>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {/* Locked Quotes History */}
              <section className="clinical-card p-5 lg:col-span-5">
                <h2 className="text-sm font-semibold text-ink-primary">
                  Locked Quote Snapshots
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Approved LKR treatment estimates saved in the clinic record.
                </p>

                {!history?.quotes.length ? (
                  <p className="mt-6 rounded-lg border border-dashed border-border p-6 text-center text-xs text-ink-muted">
                    No approved quotes yet.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-2.5">
                    {history.quotes.map((q, idx) => (
                      <li
                        key={q.id}
                        className="rounded-lg border border-border bg-muted-surface/35 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="clinical-num text-xs font-semibold text-ink-primary">
                                {q.id.toUpperCase()}
                              </span>
                              {idx === 0 ? (
                                <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                                  Latest
                                </span>
                              ) : null}
                              {q.is_locked ? (
                                <Lock
                                  className="h-3 w-3 text-clinical-scl-text"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </div>
                            <p className="clinical-num mt-0.5 text-[11px] text-ink-muted">
                              {formatDate(q.approved_at)}
                            </p>
                          </div>

                          <span className="clinical-num text-sm font-bold text-ink-primary">
                            {formatLkr(q.total_lkr)}
                          </span>
                        </div>

                        <div className="clinical-num mt-2 flex flex-wrap gap-2 text-[11px] text-ink-secondary">
                          <span>V1: {formatLkr(q.visit1_lkr)}</span>
                          {q.visit2_lkr > 0 ? <span>· V2: {formatLkr(q.visit2_lkr)}</span> : null}
                          {q.visit3_lkr > 0 ? <span>· V3: {formatLkr(q.visit3_lkr)}</span> : null}
                        </div>

                        <div className="mt-2.5 flex justify-end">
                          <Link
                            href={`/handout/${patientId}?quote=${encodeURIComponent(q.id)}`}
                            prefetch={true}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                          >
                            <span>Open Handout</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
