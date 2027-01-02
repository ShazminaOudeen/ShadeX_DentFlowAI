"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarCheck,
  Clock,
  MessageSquare,
  RefreshCw,
  Search,
  Users,
  Wallet,
  WifiOff,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AllergyPill } from "@/components/StatusBadge";
import {
  ReminderModal,
  type FollowUpRecord,
} from "@/components/ReminderModal";
import { CLINIC_CHAIRS, loadClinicSession } from "@/lib/clinicState";
import {
  LANGUAGE_SHORT_BADGE,
  STATUS_LABELS,
  UI_COPY,
  formatLkr,
} from "@/lib/followupI18n";
import { API_BASE_URL, type FollowUpStatus } from "@/lib/types";

interface FollowUpSummary {
  active_multi_visit_plans: number;
  active_total_plans: number;
  avg_charting_seconds: number | null;
  baseline_manual_seconds: number;
  avg_time_saved_seconds: number | null;
  multi_visit_lkr_pipeline: number;
  remaining_visits_lkr: number;
  counts: {
    all: number;
    advised: number;
    scheduled: number;
    completed: number;
  };
}

type StatusFilter = "all" | FollowUpStatus;

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "advised", label: "Advised" },
  { key: "scheduled", label: "Scheduled" },
  { key: "completed", label: "Completed" },
];

const STATUS_SELECT_TONES: Record<FollowUpStatus, string> = {
  advised: "border-clinical-rct-border bg-clinical-rct-bg text-clinical-rct-text",
  scheduled: "border-brand/30 bg-brand-soft text-brand",
  completed: "border-clinical-scl-border bg-clinical-scl-bg text-clinical-scl-text",
};

function formatTimestamp(iso: string | null): string {
  if (!iso) return "Not sent yet";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = date.getDate();
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const time = date.toLocaleTimeString("en-LK", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} ${month} ${year}, ${time}`;
}

export default function FollowUpPage() {
  const [clinicName, setClinicName] = useState(CLINIC_CHAIRS[0].clinicName);
  const [chairLabel, setChairLabel] = useState(CLINIC_CHAIRS[0].chairId);
  const [items, setItems] = useState<FollowUpRecord[]>([]);
  const [summary, setSummary] = useState<FollowUpSummary | null>(null);
  const [activeTab, setActiveTab] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorKind, setErrorKind] = useState<"none" | "offline" | "error">("none");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedReminder, setSelectedReminder] = useState<FollowUpRecord | null>(
    null
  );

  const loadData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorKind("none");
    setErrorMessage(null);
    setActionError(null);

    try {
      const [listRes, summaryRes] = await Promise.all([
        fetch(`${API_BASE_URL}/follow-ups`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/follow-ups/summary`, { cache: "no-store" }),
      ]);

      if (!listRes.ok || !summaryRes.ok) {
        throw new Error(
          `Backend returned an error (${listRes.status}/${summaryRes.status}).`
        );
      }

      const [listData, summaryData] = (await Promise.all([
        listRes.json(),
        summaryRes.json(),
      ])) as [FollowUpRecord[], FollowUpSummary];

      setItems(listData);
      setSummary(summaryData);
    } catch (err) {
      const isNetworkFailure =
        err instanceof TypeError ||
        (err instanceof Error &&
          /failed to fetch|networkerror|load failed/i.test(err.message));

      setErrorKind(isNetworkFailure ? "offline" : "error");
      setErrorMessage(
        isNetworkFailure
          ? `Cannot reach the DentFlow API at ${API_BASE_URL}. Make sure the FastAPI backend is running and try again.`
          : err instanceof Error
            ? err.message
            : "Something went wrong while loading follow-up records."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const saved = loadClinicSession();
    setClinicName(saved.clinicName);
    setChairLabel(saved.chairId);
    void loadData(false);
  }, [loadData]);

  const refreshSummary = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/follow-ups/summary`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as FollowUpSummary;
        setSummary(data);
      }
    } catch {
      // Non-fatal: table state already updated
    }
  }, []);

  const handleStatusChange = useCallback(
    async (followupId: string, nextStatus: FollowUpStatus) => {
      setUpdatingId(followupId);
      setActionError(null);
      try {
        const res = await fetch(`${API_BASE_URL}/follow-ups/${followupId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) {
          throw new Error(`Failed to update status (HTTP ${res.status}).`);
        }
        const updated = (await res.json()) as FollowUpRecord;
        setItems((prev) =>
          prev.map((row) => (row.id === followupId ? updated : row))
        );
        await refreshSummary();
      } catch (err) {
        setActionError(
          err instanceof Error
            ? err.message
            : "Could not save status change. Backend may be offline."
        );
      } finally {
        setUpdatingId(null);
      }
    },
    [refreshSummary]
  );

  const handleMarkReminded = useCallback(
    async (followupId: string) => {
      const res = await fetch(`${API_BASE_URL}/follow-ups/${followupId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mark_reminded: true }),
      });
      if (!res.ok) {
        throw new Error(`Could not save reminder timestamp (HTTP ${res.status}).`);
      }
      const updated = (await res.json()) as FollowUpRecord;
      setItems((prev) =>
        prev.map((row) => (row.id === followupId ? updated : row))
      );
      await refreshSummary();
    },
    [refreshSummary]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((row) => {
      if (activeTab !== "all" && row.status !== activeTab) return false;
      if (!q) return true;
      const name = (row.patient_name ?? "").toLowerCase();
      const phone = (row.patient_phone ?? "").toLowerCase();
      const summaryText = (row.procedure_summary ?? "").toLowerCase();
      const nextVisit = (row.next_visit_label ?? "").toLowerCase();
      return (
        name.includes(q) ||
        phone.includes(q) ||
        summaryText.includes(q) ||
        nextVisit.includes(q)
      );
    });
  }, [items, activeTab, searchQuery]);

  const counts = summary?.counts ?? {
    all: items.length,
    advised: items.filter((r) => r.status === "advised").length,
    scheduled: items.filter((r) => r.status === "scheduled").length,
    completed: items.filter((r) => r.status === "completed").length,
  };

  return (
    <AppShell clinicName={clinicName} chairLabel={chairLabel}>
      <div className="space-y-6">
        {/* Page header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
              {UI_COPY.en.followUpTitle}
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              {UI_COPY.en.followUpSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={loading || refreshing}
            className="btn-secondary w-full sm:w-auto"
          >
            <RefreshCw
              className={`h-4 w-4 shrink-0 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>

        {/* KPI summary row */}
        <section
          aria-label="Follow-up KPI summary"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          {/* Card 1: Active Multi-Visit Plans */}
          <div className="clinical-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-secondary">
                Active Multi-Visit Plans
              </span>
              <Users className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            </div>
            <p className="clinical-num mt-2 text-2xl font-semibold text-ink-primary">
              {loading ? "—" : (summary?.active_multi_visit_plans ?? 0)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {loading
                ? "Loading active plans..."
                : `${summary?.active_total_plans ?? 0} total Advised / Scheduled`}
            </p>
          </div>

          {/* Card 2: Avg. Charting Time Saved (est.) */}
          <div className="clinical-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-secondary">
                Avg. Charting Time Saved (est.)
              </span>
              <Clock className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            </div>
            <p className="clinical-num mt-2 text-2xl font-semibold text-ink-primary">
              {loading
                ? "—"
                : summary?.avg_time_saved_seconds != null
                  ? `${summary.avg_time_saved_seconds}s est.`
                  : "—"}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {loading
                ? "Calculating from consultations..."
                : `vs. ${summary?.baseline_manual_seconds ?? 120}s baseline · avg ${summary?.avg_charting_seconds ?? 0}s (excl. idle >300s)`}
            </p>
          </div>

          {/* Card 3: Multi-Visit LKR Pipeline */}
          <div className="clinical-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-secondary">
                Multi-Visit LKR Pipeline
              </span>
              <Wallet className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            </div>
            <p className="clinical-num mt-2 text-2xl font-semibold text-ink-primary">
              {loading
                ? "—"
                : formatLkr(summary?.multi_visit_lkr_pipeline ?? 0)}
            </p>
            <p className="clinical-num mt-1 text-xs text-ink-muted">
              {loading
                ? "Loading pipeline..."
                : `${formatLkr(summary?.remaining_visits_lkr ?? 0)} remaining (Visits 2–3)`}
            </p>
          </div>
        </section>

        {/* Action error toast/banner */}
        {actionError ? (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg border border-clinical-car-border bg-clinical-car-bg px-4 py-3 text-sm text-clinical-car-text"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-xs font-medium underline"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {/* Filter bar */}
        <div className="clinical-card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
            {/* Status tabs */}
            <div
              role="tablist"
              aria-label="Filter follow-ups by status"
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-0"
            >
              {STATUS_TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                const count = counts[tab.key];
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? "bg-brand text-white"
                        : "bg-muted-surface text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`clinical-num rounded px-1.5 py-0.5 text-xs ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-surface text-ink-secondary"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search input */}
            <div className="relative w-full md:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or phone..."
                aria-label="Search follow-ups by patient name or phone"
                className="min-h-touch w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          {/* States: Loading / Offline / Error / Empty / Data */}
          {loading ? (
            <div className="space-y-3 p-4" aria-live="polite" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-lg border border-border bg-muted-surface"
                />
              ))}
            </div>
          ) : errorKind !== "none" ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              {errorKind === "offline" ? (
                <WifiOff className="h-9 w-9 text-clinical-rct-text" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-9 w-9 text-clinical-car-text" aria-hidden="true" />
              )}
              <h2 className="mt-3 text-base font-semibold text-ink-primary">
                {errorKind === "offline"
                  ? "Backend Offline"
                  : "Could Not Load Follow-Ups"}
              </h2>
              <p className="mt-1 max-w-md text-sm text-ink-secondary">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={() => void loadData(true)}
                className="btn-primary mt-4"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry Connection</span>
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <CalendarCheck className="h-9 w-9 text-ink-muted" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-ink-primary">
                No follow-ups match your filter
              </h2>
              <p className="mt-1 max-w-sm text-sm text-ink-secondary">
                {searchQuery.trim()
                  ? "Try clearing your search or switching to the All tab."
                  : "Approved multi-visit treatment plans will appear here automatically."}
              </p>
              {searchQuery.trim() || activeTab !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveTab("all");
                  }}
                  className="btn-secondary mt-4"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted-surface/70 text-xs font-medium text-ink-secondary">
                      <th className="px-4 py-3">Patient</th>
                      <th className="px-4 py-3">Procedure Summary</th>
                      <th className="px-4 py-3">Next Visit</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last Reminded</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredItems.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-muted-surface/40"
                      >
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={`/patients/${row.patient_id}`}
                              prefetch={true}
                              className="font-medium text-ink-primary transition-colors hover:text-brand hover:underline"
                            >
                              {row.patient_name ?? row.patient_id}
                            </Link>
                            {row.preferred_lang ? (
                              <span className="rounded border border-border bg-muted-surface px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                                {LANGUAGE_SHORT_BADGE[row.preferred_lang]}
                              </span>
                            ) : null}
                          </div>
                          <p className="clinical-num mt-0.5 text-xs text-ink-secondary">
                            {row.patient_phone ?? "No phone"}
                          </p>
                          {row.allergy_note ? (
                            <AllergyPill note={row.allergy_note} className="mt-1.5" />
                          ) : null}
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <p className="text-ink-primary">
                            {row.procedure_summary || "—"}
                          </p>
                          <p className="clinical-num mt-0.5 text-xs text-ink-muted">
                            {formatLkr(row.total_lkr)}
                            {row.is_multi_visit ? " · Multi-visit" : ""}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top text-ink-primary">
                          {row.next_visit_label || "—"}
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <select
                            aria-label={`Status for ${row.patient_name ?? row.id}`}
                            value={row.status}
                            disabled={updatingId === row.id}
                            onChange={(e) =>
                              void handleStatusChange(
                                row.id,
                                e.target.value as FollowUpStatus
                              )
                            }
                            className={`min-h-[38px] rounded-md border px-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60 ${STATUS_SELECT_TONES[row.status]}`}
                          >
                            {(Object.keys(STATUS_LABELS) as FollowUpStatus[]).map(
                              (s) => (
                                <option key={s} value={s}>
                                  {STATUS_LABELS[s]}
                                </option>
                              )
                            )}
                          </select>
                        </td>

                        <td className="clinical-num px-4 py-3.5 align-top text-xs text-ink-secondary">
                          {formatTimestamp(row.last_reminded_at)}
                        </td>

                        <td className="px-4 py-3.5 text-right align-top">
                          <button
                            type="button"
                            onClick={() => setSelectedReminder(row)}
                            className="btn-secondary min-h-[38px] whitespace-nowrap px-3 text-xs transition-all active:scale-[0.98]"
                          >
                            <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Send Reminder</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile stacked cards */}
              <div className="divide-y divide-border md:hidden">
                {filteredItems.map((row) => (
                  <article key={row.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-medium text-ink-primary">
                            <Link
                              href={`/patients/${row.patient_id}`}
                              prefetch={true}
                              className="hover:text-brand hover:underline"
                            >
                              {row.patient_name ?? row.patient_id}
                            </Link>
                          </h3>
                          {row.preferred_lang ? (
                            <span className="rounded border border-border bg-muted-surface px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                              {LANGUAGE_SHORT_BADGE[row.preferred_lang]}
                            </span>
                          ) : null}
                        </div>
                        <p className="clinical-num mt-0.5 text-xs text-ink-secondary">
                          {row.patient_phone ?? "No phone"}
                        </p>
                      </div>
                      <span className="clinical-num shrink-0 text-xs font-medium text-ink-primary">
                        {formatLkr(row.total_lkr)}
                      </span>
                    </div>

                    {row.allergy_note ? (
                      <AllergyPill note={row.allergy_note} />
                    ) : null}

                    <div className="space-y-1 text-xs">
                      <p className="text-ink-secondary">
                        <span className="font-medium text-ink-primary">
                          Procedures:{" "}
                        </span>
                        {row.procedure_summary || "—"}
                      </p>
                      <p className="text-ink-secondary">
                        <span className="font-medium text-ink-primary">
                          Next Visit:{" "}
                        </span>
                        {row.next_visit_label || "—"}
                      </p>
                      <p className="clinical-num text-ink-muted">
                        Last reminded: {formatTimestamp(row.last_reminded_at)}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <select
                        aria-label={`Status for ${row.patient_name ?? row.id}`}
                        value={row.status}
                        disabled={updatingId === row.id}
                        onChange={(e) =>
                          void handleStatusChange(
                            row.id,
                            e.target.value as FollowUpStatus
                          )
                        }
                        className={`min-h-touch w-full rounded-md border px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60 sm:flex-1 ${STATUS_SELECT_TONES[row.status]}`}
                      >
                        {(Object.keys(STATUS_LABELS) as FollowUpStatus[]).map(
                          (s) => (
                            <option key={s} value={s}>
                              {STATUS_LABELS[s]}
                            </option>
                          )
                        )}
                      </select>
                      <button
                        type="button"
                        onClick={() => setSelectedReminder(row)}
                        className="btn-primary w-full transition-all active:scale-[0.98] sm:w-auto"
                      >
                        <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Send Reminder</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <ReminderModal
        item={selectedReminder}
        onClose={() => setSelectedReminder(null)}
        onMarkReminded={handleMarkReminded}
      />
    </AppShell>
  );
}
