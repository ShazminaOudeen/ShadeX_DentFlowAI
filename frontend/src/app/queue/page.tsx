"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Loader2,
  Mic,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useRole } from "@/components/RoleProvider";
import { AllergyPill } from "@/components/StatusBadge";
import {
  createWalkIn,
  fetchQueue,
  formatLangBadge,
  updatePatientStatus,
} from "@/lib/api";
import { CLINIC_CHAIRS, loadClinicSession } from "@/lib/clinicState";
import type { LanguageCode, Patient, PatientStatus } from "@/lib/types";

type StatusTab = "all" | PatientStatus;

const STATUS_META: Record<
  PatientStatus,
  { label: string; badgeClass: string; Icon: typeof Clock }
> = {
  in_chair: {
    label: "In Chair",
    badgeClass: "bg-clinical-scl-bg text-clinical-scl-text border-clinical-scl-border",
    Icon: UserCheck,
  },
  waiting: {
    label: "Waiting",
    badgeClass: "bg-clinical-rct-bg text-clinical-rct-text border-clinical-rct-border",
    Icon: Clock,
  },
  completed: {
    label: "Completed",
    badgeClass:
      "bg-clinical-neutral-bg text-clinical-neutral-text border-clinical-neutral-border",
    Icon: CheckCircle2,
  },
};

export default function QueuePage() {
  const router = useRouter();
  const { isReceptionist } = useRole();
  const [clinicName, setClinicName] = useState(CLINIC_CHAIRS[0].clinicName);
  const [chairLabel, setChairLabel] = useState(CLINIC_CHAIRS[0].chairId);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StatusTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Quick Walk-In modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLang, setPreferredLang] = useState<LanguageCode>("si");
  const [allergyNote, setAllergyNote] = useState("");
  const [chairId, setChairId] = useState("Chair 01");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadClinicSession();
    setClinicName(saved.clinicName);
    setChairLabel(saved.chairId);
    setChairId(saved.chairId);
  }, []);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchQueue("all");
      setPatients(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load clinic queue. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const counts = useMemo(() => {
    return {
      all: patients.length,
      in_chair: patients.filter((p) => p.status === "in_chair").length,
      waiting: patients.filter((p) => p.status === "waiting").length,
      completed: patients.filter((p) => p.status === "completed").length,
    };
  }, [patients]);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return patients
      .filter((p) => (activeTab === "all" ? true : p.status === activeTab))
      .filter((p) => {
        if (!q) return true;
        return (
          p.full_name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          (p.phone ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const order: Record<PatientStatus, number> = {
          in_chair: 0,
          waiting: 1,
          completed: 2,
        };
        return order[a.status] - order[b.status];
      });
  }, [patients, activeTab, searchQuery]);

  const handleStatusChange = async (patientId: string, next: PatientStatus) => {
    setUpdatingId(patientId);
    try {
      const updated = await updatePatientStatus(patientId, next);
      setPatients((prev) =>
        prev.map((p) => (p.id === patientId ? updated : p))
      );
      setToast(`${updated.full_name} marked as ${STATUS_META[next].label}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update patient status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const resetModal = () => {
    setFullName("");
    setPhone("");
    setPreferredLang("si");
    setAllergyNote("");
    setChairId(chairLabel);
    setFormError(null);
  };

  const handleCreateWalkIn = async (
    e: React.FormEvent,
    startChartingImmediately: boolean
  ) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setFormError("Please enter the patient's full name.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const created = await createWalkIn({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        preferred_lang: preferredLang,
        allergy_note: allergyNote.trim() || null,
        chair_id: chairId,
      });
      setPatients((prev) => [created, ...prev]);
      setModalOpen(false);
      resetModal();
      setToast(`Added ${created.full_name} (${created.id}) to queue.`);
      if (startChartingImmediately) {
        router.push(`/chart/${created.id}`);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not register walk-in patient."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: { key: StatusTab; label: string; count: number }[] = [
    { key: "all", label: "All Patients", count: counts.all },
    { key: "in_chair", label: "In Chair", count: counts.in_chair },
    { key: "waiting", label: "Waiting", count: counts.waiting },
    { key: "completed", label: "Completed", count: counts.completed },
  ];

  return (
    <AppShell clinicName={clinicName} chairLabel={chairLabel}>
      {/* Page header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
            Clinic Queue &amp; Patient Select
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Select a patient to launch chairside voice charting, or register a
            walk-in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetModal();
            setModalOpen(true);
          }}
          className="btn-primary shrink-0"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Quick Walk-In</span>
        </button>
      </div>

      {/* Filter bar */}
      <div className="clinical-card mt-5 flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by patient name, ID (p_001), or phone..."
            aria-label="Search patients"
            className="min-h-touch w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter queue by status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-surface text-ink-secondary hover:bg-muted-surface hover:text-ink-primary"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`clinical-num rounded px-1.5 py-0.5 text-[11px] ${
                    active ? "bg-white/20 text-white" : "bg-muted-surface text-ink-secondary"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline toast */}
      {toast ? (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-3 rounded-md border border-clinical-scl-border bg-clinical-scl-bg px-4 py-2.5 text-sm font-medium text-clinical-scl-text"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
            className="rounded p-1 hover:bg-clinical-scl-border/40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Error state */}
      {error ? (
        <div
          role="alert"
          className="mt-5 flex flex-col items-start justify-between gap-3 rounded-lg border border-clinical-car-border bg-clinical-car-bg p-4 text-sm text-clinical-car-text sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Could not sync with backend API</p>
              <p className="mt-0.5 text-xs">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadPatients()}
            className="btn-secondary shrink-0 border-clinical-car-border text-clinical-car-text hover:bg-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* Loading skeleton */}
      {loading ? (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="clinical-card animate-pulse p-5">
              <div className="h-5 w-40 rounded bg-muted-surface" />
              <div className="mt-2 h-4 w-56 rounded bg-muted-surface" />
              <div className="mt-5 h-11 w-full rounded-md bg-muted-surface" />
            </div>
          ))}
        </div>
      ) : filteredPatients.length === 0 ? (
        /* Empty state */
        <div className="clinical-card mt-5 flex flex-col items-center justify-center px-6 py-12 text-center">
          <Search className="h-7 w-7 text-ink-muted" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-ink-primary">
            No matching patients
          </p>
          <p className="mt-1 max-w-sm text-sm text-ink-secondary">
            Try clearing your search filter, switching tabs, or registering a new
            walk-in patient.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("all");
                setSearchQuery("");
              }}
              className="btn-secondary"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Quick Walk-In</span>
            </button>
          </div>
        </div>
      ) : (
        /* Patient card grid */
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredPatients.map((patient) => {
            const meta = STATUS_META[patient.status];
            const StatusIcon = meta.Icon;
            const isCurrent = patient.status === "in_chair";

            return (
              <article
                key={patient.id}
                className={`clinical-card flex flex-col justify-between p-5 transition-colors ${
                  isCurrent ? "border-brand" : "hover:border-border-strong"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-ink-primary">
                          {patient.full_name}
                        </h2>
                        <span className="rounded-md border border-border bg-muted-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                          {formatLangBadge(patient.preferred_lang)}
                        </span>
                        {isCurrent ? (
                          <span className="rounded-md bg-brand px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                            Current
                          </span>
                        ) : null}
                      </div>
                      <p className="clinical-num mt-1 text-xs text-ink-muted">
                        ID: {patient.id} &middot; {patient.chair_id}
                        {patient.phone ? ` · +${patient.phone}` : ""}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${meta.badgeClass}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  {patient.allergy_note ? (
                    <div className="mt-3">
                      <AllergyPill note={patient.allergy_note} />
                    </div>
                  ) : null}
                </div>

                {/* Card actions */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`status-${patient.id}`}
                      className="sr-only"
                    >
                      Status for {patient.full_name}
                    </label>
                    <select
                      id={`status-${patient.id}`}
                      value={patient.status}
                      disabled={updatingId === patient.id}
                      onChange={(e) =>
                        void handleStatusChange(
                          patient.id,
                          e.target.value as PatientStatus
                        )
                      }
                      className="h-10 rounded-md border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink-secondary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:opacity-50"
                    >
                      <option value="waiting">Waiting</option>
                      <option value="in_chair">In Chair</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/patients/${patient.id}`}
                      prefetch={true}
                      className="btn-secondary h-10 min-h-touch px-3 text-xs transition-all active:scale-[0.98]"
                    >
                      <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>History</span>
                    </Link>

                    {isReceptionist ? (
                      patient.has_quote === false ? (
                        <span
                          title="Waiting for Dentist voice charting and approved quote"
                          className="inline-flex h-10 min-h-touch cursor-not-allowed items-center gap-1.5 rounded-md border border-border bg-muted-surface px-3 text-xs font-medium text-ink-muted sm:text-sm"
                        >
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>No Handout Yet</span>
                        </span>
                      ) : (
                        <Link
                          href={`/handout/${patient.id}`}
                          prefetch={true}
                          className="btn-secondary h-10 min-h-touch px-3.5 text-xs transition-all active:scale-[0.98] sm:text-sm"
                        >
                          <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>View Handout</span>
                          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </Link>
                      )
                    ) : (
                      <Link
                        href={`/chart/${patient.id}`}
                        prefetch={true}
                        className="btn-primary h-10 min-h-touch px-3.5 text-xs transition-all active:scale-[0.98] sm:text-sm"
                      >
                        <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Launch Charting</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Quick Walk-In Modal */}
      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="walkin-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 p-4"
        >
          <div className="clinical-card w-full max-w-md p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="walkin-modal-title"
                  className="text-lg font-semibold text-ink-primary"
                >
                  Register Walk-In Patient
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Adds directly to the clinic queue (mock/demo data only).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-muted-surface hover:text-ink-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleCreateWalkIn(e, false)}
              className="mt-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="walkin-name"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Patient Full Name <span className="text-clinical-car-text">*</span>
                </label>
                <input
                  id="walkin-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dineth Silva"
                  className="mt-1.5 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="walkin-phone"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    WhatsApp Number (optional)
                  </label>
                  <input
                    id="walkin-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="94770000199"
                    className="clinical-num mt-1.5 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="walkin-chair"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Operatory Chair
                  </label>
                  <select
                    id="walkin-chair"
                    value={chairId}
                    onChange={(e) => setChairId(e.target.value)}
                    className="mt-1.5 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    {CLINIC_CHAIRS.map((c) => (
                      <option key={c.chairId} value={c.chairId}>
                        {c.chairId}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="walkin-lang"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Preferred Handout Language
                </label>
                <select
                  id="walkin-lang"
                  value={preferredLang}
                  onChange={(e) =>
                    setPreferredLang(e.target.value as LanguageCode)
                  }
                  className="mt-1.5 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  <option value="en">English (EN)</option>
                  <option value="si">Sinhala + English (EN / SI)</option>
                  <option value="ta">Tamil + English (EN / TA)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="walkin-allergy"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Allergy Note (optional)
                </label>
                <input
                  id="walkin-allergy"
                  type="text"
                  value={allergyNote}
                  onChange={(e) => setAllergyNote(e.target.value)}
                  placeholder="e.g. Penicillin, Latex, NSAIDs"
                  className="mt-1.5 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-md border border-clinical-car-border bg-clinical-car-bg px-3 py-2 text-xs font-medium text-clinical-car-text"
                >
                  {formError}
                </p>
              ) : null}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={
                    isReceptionist
                      ? "btn-primary transition-all active:scale-[0.98]"
                      : "btn-secondary border-brand/40 text-brand transition-all hover:bg-brand-soft active:scale-[0.98]"
                  }
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>{submitting ? "Saving..." : "Add to Queue"}</span>
                </button>
                {!isReceptionist ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={(e) => void handleCreateWalkIn(e, true)}
                    className="btn-primary transition-all active:scale-[0.98]"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                    ) : null}
                    <span>{submitting ? "Saving..." : "Start Charting →"}</span>
                  </button>
                ) : null}
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
