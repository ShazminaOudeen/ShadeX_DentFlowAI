"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useRole } from "@/components/RoleProvider";
import { StatusBadge } from "@/components/StatusBadge";
import {
  FALLBACK_FEES,
  fetchFees,
  formatLkr,
  updateFees,
} from "@/lib/api";
import { CLINIC_CHAIRS, loadClinicSession } from "@/lib/clinicState";
import type { FeeScheduleItem, VisitStage } from "@/lib/types";

const STAGE_OPTIONS: { value: VisitStage; label: string }[] = [
  { value: 1, label: "Visit 1: Today" },
  { value: 2, label: "Visit 2: Next Week" },
  { value: 3, label: "Visit 3: Final" },
];

export default function FeeSchedulePage() {
  const { isReceptionist } = useRole();
  const [clinicName, setClinicName] = useState(CLINIC_CHAIRS[0].clinicName);
  const [chairLabel, setChairLabel] = useState(CLINIC_CHAIRS[0].chairId);

  const [savedFees, setSavedFees] = useState<FeeScheduleItem[]>([]);
  const [draftFees, setDraftFees] = useState<FeeScheduleItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [offlineFallback, setOfflineFallback] = useState(false);

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setError(null);
    setOfflineFallback(false);
    try {
      const rows = await fetchFees();
      const sorted = [...rows].sort((a, b) => a.code.localeCompare(b.code));
      setSavedFees(sorted);
      setDraftFees(sorted.map((r) => ({ ...r })));
    } catch {
      const sorted = [...FALLBACK_FEES].sort((a, b) =>
        a.code.localeCompare(b.code)
      );
      setSavedFees(sorted);
      setDraftFees(sorted.map((r) => ({ ...r })));
      setOfflineFallback(true);
      setError(
        "Could not reach the backend API — showing offline default fees. Saving requires the backend connection."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = loadClinicSession();
    setClinicName(saved.clinicName);
    setChairLabel(saved.chairId);
    void loadSchedule();
  }, [loadSchedule]);

  const savedByCode = useMemo(
    () => new Map(savedFees.map((item) => [item.code, item])),
    [savedFees]
  );

  const changedItems = useMemo(
    () =>
      draftFees.filter((item) => {
        const orig = savedByCode.get(item.code);
        if (!orig) return true;
        return (
          orig.default_fee_lkr !== item.default_fee_lkr ||
          orig.default_visit_stage !== item.default_visit_stage
        );
      }),
    [draftFees, savedByCode]
  );

  const filteredFees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return draftFees;
    return draftFees.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.name_en.toLowerCase().includes(q) ||
        item.name_si.toLowerCase().includes(q) ||
        item.name_ta.toLowerCase().includes(q)
    );
  }, [draftFees, searchQuery]);

  const updateRow = (
    code: string,
    patch: Partial<Pick<FeeScheduleItem, "default_fee_lkr" | "default_visit_stage">>
  ) => {
    setToast(null);
    setDraftFees((prev) =>
      prev.map((row) => (row.code === code ? { ...row, ...patch } : row))
    );
  };

  const handleReset = () => {
    setDraftFees(savedFees.map((r) => ({ ...r })));
    setToast(null);
    setError(null);
  };

  const handleSave = async () => {
    if (isReceptionist || changedItems.length === 0 || saving) return;
    setSaving(true);
    setError(null);
    setToast(null);
    try {
      await updateFees(changedItems);
      const refreshed = await fetchFees();
      const sorted = [...refreshed].sort((a, b) => a.code.localeCompare(b.code));
      setSavedFees(sorted);
      setDraftFees(sorted.map((r) => ({ ...r })));
      setOfflineFallback(false);
      setToast(
        `Saved ${changedItems.length} procedure ${
          changedItems.length === 1 ? "price" : "prices"
        } — new charts and quotes will use these defaults immediately.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save fee changes. Ensure backend API is reachable."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell clinicName={clinicName} chairLabel={chairLabel}>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
              Clinic Fee Schedule &amp; Settings
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Configure default LKR procedure prices and visit stages. Updates apply immediately to new voice-mapped charts and quotes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadSchedule()}
              disabled={loading || saving}
              className="btn-secondary transition-all active:scale-[0.98]"
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>

            {changedItems.length > 0 && !isReceptionist ? (
              <button
                type="button"
                onClick={handleReset}
                disabled={saving}
                className="btn-secondary transition-all active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}

            <button
              type="button"
              disabled={
                isReceptionist ||
                offlineFallback ||
                changedItems.length === 0 ||
                saving
              }
              onClick={() => void handleSave()}
              className="btn-primary transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {saving
                  ? "Saving..."
                  : changedItems.length > 0
                    ? `Save Changes (${changedItems.length})`
                    : "All Saved"}
              </span>
            </button>
          </div>
        </div>

        {/* Receptionist read-only banner */}
        {isReceptionist ? (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 sm:text-sm"
          >
            <Lock className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              <span className="font-semibold">Receptionist Mode</span> — Clinic fee schedule is read-only. Switch to Dentist to edit default LKR prices.
            </span>
          </div>
        ) : null}

        {/* Toast / error */}
        {toast ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-clinical-scl-border bg-clinical-scl-bg px-4 py-3 text-sm font-medium text-clinical-scl-text"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-clinical-car-border bg-clinical-car-bg px-4 py-3 text-sm text-clinical-car-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* Main fee schedule card */}
        <section className="clinical-card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-80">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search code or procedure name..."
                aria-label="Search fee schedule"
                className="min-h-touch w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <p className="clinical-num text-xs text-ink-muted">
              {filteredFees.length} of {draftFees.length} procedures · Historical locked quotes stay unchanged
            </p>
          </div>

          {loading ? (
            <div className="space-y-2.5 p-4" aria-live="polite" aria-busy="true">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-12 animate-pulse rounded-md bg-muted-surface"
                />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted-surface/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Procedure Name (EN / SI / TA)</th>
                    <th className="px-4 py-3">Default LKR Fee</th>
                    <th className="px-4 py-3">Default Visit Stage</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredFees.map((item) => {
                    const orig = savedByCode.get(item.code);
                    const isDirty =
                      Boolean(orig) &&
                      (orig?.default_fee_lkr !== item.default_fee_lkr ||
                        orig?.default_visit_stage !== item.default_visit_stage);

                    return (
                      <tr
                        key={item.code}
                        className={`transition-colors ${
                          isDirty ? "bg-amber-50/50" : "hover:bg-muted-surface/35"
                        }`}
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge code={item.code} />
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-medium text-ink-primary">
                            {item.name_en}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            <span className="font-sinhala">{item.name_si}</span>
                            {" · "}
                            <span className="font-tamil">{item.name_ta}</span>
                          </p>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-ink-muted">
                              LKR
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={100}
                              disabled={isReceptionist || saving}
                              aria-label={`Default fee in LKR for ${item.name_en}`}
                              value={item.default_fee_lkr}
                              onChange={(e) => {
                                const parsed = Math.max(
                                  0,
                                  Number.parseInt(e.target.value || "0", 10) || 0
                                );
                                updateRow(item.code, {
                                  default_fee_lkr: parsed,
                                });
                              }}
                              className="clinical-num h-9 w-28 rounded-md border border-border-strong bg-surface px-2.5 text-right text-sm font-medium text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:bg-muted-surface disabled:opacity-75"
                            />
                          </div>
                          {isDirty && orig ? (
                            <p className="clinical-num mt-0.5 text-[10px] text-amber-700">
                              Was {formatLkr(orig.default_fee_lkr)}
                            </p>
                          ) : null}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <select
                            aria-label={`Default visit stage for ${item.name_en}`}
                            value={item.default_visit_stage}
                            disabled={isReceptionist || saving}
                            onChange={(e) =>
                              updateRow(item.code, {
                                default_visit_stage: Number(
                                  e.target.value
                                ) as VisitStage,
                              })
                            }
                            className="h-9 rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:bg-muted-surface disabled:opacity-75"
                          >
                            {STAGE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isDirty ? (
                            <span className="inline-flex rounded-md border border-clinical-rct-border bg-clinical-rct-bg px-2 py-0.5 text-[11px] font-semibold text-clinical-rct-text">
                              Unsaved
                            </span>
                          ) : (
                            <span className="inline-flex rounded-md border border-border bg-muted-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                              Synced
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
