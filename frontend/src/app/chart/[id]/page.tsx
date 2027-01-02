"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  History,
  LayoutGrid,
  Mic,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Odontogram32 } from "@/components/Odontogram32";
import { Odontogram3DErrorBoundary } from "@/components/Odontogram3DErrorBoundary";
import { ReadOnlyRoleBanner } from "@/components/ReadOnlyRoleBanner";
import { useRole } from "@/components/RoleProvider";
import { AllergyPill, StatusBadge } from "@/components/StatusBadge";
import { useChairsideTimer } from "@/components/TimerProvider";
import { VoiceCapture, type VoiceState } from "@/components/VoiceCapture";

const Odontogram3D = dynamic(() => import("@/components/Odontogram3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[400px] items-center justify-center rounded-lg border border-border bg-muted-surface text-xs font-medium text-ink-secondary">
      Loading 3D dental arch...
    </div>
  ),
});
import {
  FALLBACK_FEES,
  FALLBACK_SAMPLES,
  fetchFees,
  fetchPatient,
  fetchSampleVoiceClips,
  formatLangBadge,
  formatLkr,
  localFallbackParse,
  parseVoiceTranscript,
  updatePatientStatus,
  type SampleVoiceClip,
} from "@/lib/api";
import {
  CLINIC_CHAIRS,
  clearTimerStart,
  loadChartDraft,
  loadClinicSession,
  loadTimerStart,
  saveChartDraft,
  saveTimerStart,
} from "@/lib/clinicState";
import type {
  FeeScheduleItem,
  Patient,
  ToothFinding,
  VisitStage,
} from "@/lib/types";

const SURFACES = [
  "distal",
  "mesial",
  "occlusal",
  "buccal",
  "lingual",
  "palatal",
  "incisal",
  "full",
];

export default function ChartPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isReceptionist } = useRole();
  const patientId = params?.id || "p_001";

  const [clinicName, setClinicName] = useState(CLINIC_CHAIRS[0].clinicName);
  const [chairLabel, setChairLabel] = useState(CLINIC_CHAIRS[0].chairId);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [fees, setFees] = useState<FeeScheduleItem[]>(FALLBACK_FEES);
  const [samples, setSamples] = useState<SampleVoiceClip[]>(FALLBACK_SAMPLES);
  const [selectedSampleId, setSelectedSampleId] = useState(
    FALLBACK_SAMPLES[0].id
  );

  const [findings, setFindings] = useState<ToothFinding[]>([]);
  const [transcript, setTranscript] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceState>("ready");
  const [engineLabel, setEngineLabel] = useState<string | null>(null);
  const [lowConfidence, setLowConfidence] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [respeakTrigger, setRespeakTrigger] = useState(0);
  const [offlineNote, setOfflineNote] = useState<string | null>(null);

  // Chairside <=90s KPI timer (synced with global TimerProvider)
  const chairsideTimer = useChairsideTimer();
  const [timerStartMs, setTimerStartMs] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);

  // Chart view toggle (2D default for Round 2 parity & print/PDF safety)
  const [chartView, setChartView] = useState<"2d" | "3d">("2d");

  // Manual tooth quick-edit drawer
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [manualCode, setManualCode] = useState("RCT");
  const [manualSurface, setManualSurface] = useState("distal");
  const [manualCondition, setManualCondition] = useState("");
  const [manualStage, setManualStage] = useState<VisitStage>(1);

  const { syncPatient } = chairsideTimer;

  useEffect(() => {
    const saved = loadClinicSession();
    setClinicName(saved.clinicName);
    setChairLabel(saved.chairId);
    syncPatient(patientId);

    const existingDraft = loadChartDraft(patientId);
    if (existingDraft && existingDraft.findings.length > 0) {
      setFindings(existingDraft.findings);
      setTranscript(existingDraft.transcript);
      setVoiceState("mapped");
      setElapsedSeconds(existingDraft.elapsedSeconds);
    } else {
      setFindings([]);
      setTranscript("");
      setVoiceState("ready");
      setElapsedSeconds(null);
    }

    const savedStart = loadTimerStart(patientId);
    setTimerStartMs(savedStart);
    if (!savedStart && !existingDraft?.elapsedSeconds) {
      setElapsedSeconds(null);
    }
  }, [patientId, syncPatient]);

  // Load patient, fees, and sample clips in parallel for faster operatory load
  useEffect(() => {
    let active = true;
    (async () => {
      const [patientRes, feesRes, clipsRes] = await Promise.allSettled([
        fetchPatient(patientId),
        fetchFees(),
        fetchSampleVoiceClips(),
      ]);

      if (!active) return;

      if (patientRes.status === "fulfilled") {
        setPatient(patientRes.value);
      } else {
        setPatient({
          id: patientId,
          full_name: patientId === "p_001" ? "Kasun Perera" : `Patient ${patientId}`,
          phone: "94770000101",
          preferred_lang: "si",
          allergy_note: patientId === "p_001" ? "Penicillin" : null,
          status: "in_chair",
          chair_id: chairLabel,
          created_at: new Date().toISOString(),
        });
        setOfflineNote("Showing offline demo profile — API unreachable.");
      }

      if (feesRes.status === "fulfilled" && feesRes.value.length > 0) {
        setFees(feesRes.value);
      }

      if (clipsRes.status === "fulfilled" && clipsRes.value.length > 0) {
        setSamples(clipsRes.value);
        setSelectedSampleId(clipsRes.value[0].id);
      }
    })();
    return () => {
      active = false;
    };
  }, [patientId, chairLabel]);

  // Move a waiting patient into "in_chair" automatically when the Dentist opens charting
  useEffect(() => {
    if (!patient || isReceptionist || patient.status !== "waiting") return;
    if (offlineNote) return;
    let active = true;
    updatePatientStatus(patient.id, "in_chair")
      .then((updated) => {
        if (active) setPatient(updated);
      })
      .catch(() => {
        // Non-fatal if offline or backend unavailable
      });
    return () => {
      active = false;
    };
  }, [patient, isReceptionist, offlineNote]);

  // Live 1s timer tick once started
  useEffect(() => {
    if (!timerStartMs) return;
    const update = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - timerStartMs) / 1000)));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [timerStartMs]);

  // Persist draft so M4 (/quote/[id]) picks up exact mapped/edited findings
  useEffect(() => {
    saveChartDraft({
      patientId,
      transcript,
      findings,
      elapsedSeconds: elapsedSeconds ?? 0,
      updatedAt: new Date().toISOString(),
    });
  }, [patientId, transcript, findings, elapsedSeconds]);

  const ensureTimerStarted = () => {
    if (!timerStartMs) {
      const now = Date.now();
      setTimerStartMs(now);
      saveTimerStart(patientId, now);
    }
    chairsideTimer.start(chairsideTimer.isStopped, patientId);
  };

  const totalLkr = useMemo(
    () => findings.reduce((sum, item) => sum + (item.fee_lkr || 0), 0),
    [findings]
  );

  // Guard against stale async parses if the user restarts or clears mid-audio
  const parseRunIdRef = useRef(0);

  const runParse = async (
    text: string,
    waitForAudio?: Promise<void>,
    fallbackText?: string
  ) => {
    const runId = ++parseRunIdRef.current;
    ensureTimerStarted();
    setTranscript(waitForAudio ? "" : text);
    setFindings([]);
    setVoiceState("parsing");
    setBannerMessage(null);
    setOfflineNote(null);

    const parsePromise = parseVoiceTranscript(patientId, text)
      .then((result) => ({ ok: true as const, result }))
      .catch(() => ({
        ok: false as const,
        result: localFallbackParse(fallbackText ?? text),
      }));

    // Parse in parallel for zero extra lag, but wait until audio finishes before revealing findings
    const [outcome] = await Promise.all([
      parsePromise,
      waitForAudio ?? Promise.resolve(),
    ]);

    if (parseRunIdRef.current !== runId) return;

    const { result } = outcome;
    setTranscript(text);
    setFindings(result.findings);
    setLowConfidence(result.low_confidence);
    setEngineLabel(outcome.ok ? result.engine : "offline-fallback");
    setVoiceState("mapped");

    if (outcome.ok) {
      if (result.low_confidence) {
        setBannerMessage(
          "Could not confidently map every tooth or procedure. Re-speak clearly or tap a tooth on the chart to fix manually."
        );
      }
    } else {
      setOfflineNote("API unreachable — parsed locally with offline regex fallback.");
      if (result.low_confidence) {
        setBannerMessage(
          "Ambiguous dictation detected (offline fallback). Re-speak or tap a tooth to add findings manually."
        );
      }
    }
  };

  const handlePlaySample = (
    clip: SampleVoiceClip,
    selectedTranscript?: string,
    waitForAudio?: Promise<void>
  ) => {
    void runParse(
      selectedTranscript ?? clip.transcript,
      waitForAudio,
      clip.transcript
    );
  };

  const handleRemoveFinding = (index: number) => {
    setFindings((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleClearAll = () => {
    parseRunIdRef.current += 1;
    setFindings([]);
    setTranscript("");
    setLowConfidence(false);
    setBannerMessage(null);
    setEngineLabel(null);
    setVoiceState("ready");
    setTimerStartMs(null);
    setElapsedSeconds(null);
    clearTimerStart(patientId);
    chairsideTimer.reset();
  };

  const openToothDrawer = (fdi: number) => {
    if (isReceptionist) return;
    setSelectedTooth(fdi);
    const defaultFee = fees.find((f) => f.code === manualCode) ?? fees[0];
    if (defaultFee) {
      setManualCode(defaultFee.code);
      setManualStage(defaultFee.default_visit_stage);
    }
  };

  const handleAddManualFinding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTooth) return;
    const feeItem = fees.find((f) => f.code === manualCode) ?? fees[0];
    if (!feeItem) return;

    const newItem: ToothFinding = {
      tooth_fdi: selectedTooth,
      surface: manualSurface,
      condition: manualCondition.trim() || feeItem.name_en,
      procedure_code: feeItem.code,
      fee_lkr: feeItem.default_fee_lkr,
      visit_stage: manualStage,
      confidence: 1.0,
      confirmed: true,
    };

    setFindings((prev) => [...prev, newItem]);
    setManualCondition("");
    setLowConfidence(false);
    setBannerMessage(null);
    setVoiceState("mapped");
    if (!engineLabel) setEngineLabel("manual");
  };

  const handleProceedQuote = () => {
    saveChartDraft({
      patientId,
      transcript,
      findings,
      elapsedSeconds: elapsedSeconds ?? 0,
      updatedAt: new Date().toISOString(),
    });
    router.push(`/quote/${patientId}`);
  };

  const toothFindings = useMemo(
    () =>
      selectedTooth === null
        ? []
        : findings
            .map((item, index) => ({ item, index }))
            .filter(({ item }) => item.tooth_fdi === selectedTooth),
    [findings, selectedTooth]
  );

  return (
    <AppShell
      clinicName={clinicName}
      chairLabel={patient?.chair_id ?? chairLabel}
      patientId={patientId}
      timerSeconds={elapsedSeconds}
    >
      <div className="pb-32 md:pb-24">
        {/* Patient Header Strip */}
        <div className="clinical-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/queue"
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-ink-secondary hover:bg-muted-surface hover:text-ink-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Queue</span>
            </Link>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold text-ink-primary">
                  {patient?.full_name ?? "Loading patient..."}
                </h1>
                <span className="clinical-num text-xs text-ink-muted">
                  {patient?.id ?? patientId}
                </span>
                {patient ? (
                  <span className="rounded-md border border-border bg-muted-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                    {formatLangBadge(patient.preferred_lang)}
                  </span>
                ) : null}
                <AllergyPill note={patient?.allergy_note} />
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                {clinicName} ({patient?.chair_id ?? chairLabel})
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href={`/patients/${patientId}`}
              prefetch={true}
              className="btn-secondary h-9 min-h-[36px] shrink-0 px-3 text-xs transition-all active:scale-[0.98]"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>History</span>
            </Link>

            {findings.length > 0 && !isReceptionist ? (
              <button
                type="button"
                onClick={handleClearAll}
                className="btn-secondary h-9 min-h-[36px] shrink-0 px-3 text-xs transition-all active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Chart</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Receptionist read-only guard */}
        {isReceptionist ? (
          <div className="mt-3">
            <ReadOnlyRoleBanner patientId={patientId} />
          </div>
        ) : null}

        {/* Honest offline notice */}
        {offlineNote ? (
          <div className="mt-3 rounded-md border border-border-strong bg-muted-surface px-3.5 py-2 text-xs text-ink-secondary">
            {offlineNote}
          </div>
        ) : null}

        {/* Low-Confidence Recovery Banner (M3.6) */}
        {lowConfidence ? (
          <div
            role="alert"
            className="mt-4 flex flex-col justify-between gap-3 rounded-lg border border-clinical-rct-border bg-clinical-rct-bg p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5 text-clinical-rct-text">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold">
                  Low-Confidence Voice Input — Please Verify
                </p>
                <p className="mt-0.5 text-xs">
                  {bannerMessage ??
                    "Some spoken words could not be mapped to a valid FDI tooth."}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                disabled={isReceptionist}
                onClick={() => setRespeakTrigger((n) => n + 1)}
                className="btn-secondary h-10 min-h-touch border-clinical-rct-border bg-surface text-xs text-clinical-rct-text hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>Re-speak</span>
              </button>
              <button
                type="button"
                disabled={isReceptionist}
                onClick={() => openToothDrawer(16)}
                className="btn-primary h-10 min-h-touch text-xs disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Tap Tooth to Fix Manually</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Main 2-column charting layout */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
          {/* Left: 32-Tooth FDI Odontogram (2D Chart default | 3D Arch toggle) */}
          <section className="clinical-card p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-bold tracking-tight text-ink-primary">
                    32-Tooth FDI Odontogram
                  </h2>
                  <div
                    role="tablist"
                    aria-label="Odontogram view mode"
                    className="no-print inline-flex items-center rounded-md border border-border bg-muted-surface p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={chartView === "2d"}
                      onClick={() => setChartView("2d")}
                      className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors ${
                        chartView === "2d"
                          ? "bg-surface text-brand shadow-sm"
                          : "text-ink-secondary hover:text-ink-primary"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>2D Chart</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={chartView === "3d"}
                      onClick={() => setChartView("3d")}
                      className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors ${
                        chartView === "3d"
                          ? "bg-surface text-brand shadow-sm"
                          : "text-ink-secondary hover:text-ink-primary"
                      }`}
                    >
                      <Box className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>3D Arch</span>
                    </button>
                  </div>
                </div>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Tap any tooth for manual edit/override, or dictate hands-free
                  below.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge code="CAR" tone="car" />
                <StatusBadge code="RCT / CRN" tone="rct" />
                <StatusBadge code="SCL" tone="scl" />
                <StatusBadge code="FIL / EXT" tone="neutral" />
              </div>
            </div>

            <div className="mt-6">
              {chartView === "3d" ? (
                <Odontogram3DErrorBoundary
                  fallback={
                    <Odontogram32
                      findings={findings}
                      selectedTooth={selectedTooth}
                      onSelectTooth={openToothDrawer}
                    />
                  }
                >
                  <Odontogram3D
                    findings={findings}
                    selectedTooth={selectedTooth}
                    onSelectTooth={openToothDrawer}
                  />
                </Odontogram3DErrorBoundary>
              ) : (
                <Odontogram32
                  findings={findings}
                  selectedTooth={selectedTooth}
                  onSelectTooth={openToothDrawer}
                />
              )}
            </div>

            {/* Active transcript preview */}
            {transcript ? (
              <div className="mt-5 rounded-md border border-border bg-muted-surface px-3.5 py-2.5 text-xs text-ink-secondary">
                <span className="font-semibold uppercase tracking-wider text-ink-muted">
                  Transcript:{" "}
                </span>
                <span>&ldquo;{transcript}&rdquo;</span>
              </div>
            ) : null}
          </section>

          {/* Right: Live Parsed Findings */}
          <aside className="clinical-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 className="text-base font-semibold text-ink-primary">
                    Live Parsed Findings
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Mapped to clinic LKR fee schedule.
                  </p>
                </div>
                <span className="clinical-num rounded-md border border-border bg-muted-surface px-2 py-0.5 text-xs font-medium text-ink-secondary">
                  {findings.length} {findings.length === 1 ? "item" : "items"}
                </span>
              </div>

              {findings.length === 0 ? (
                <div className="mt-6 flex flex-col items-center justify-center rounded-md border border-dashed border-border-strong bg-muted-surface/60 px-4 py-12 text-center">
                  <Mic className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-medium text-ink-secondary">
                    No findings recorded yet.
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Click &ldquo;Play Sample Voice Note&rdquo;, speak, or tap
                    any tooth to begin.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-0.5">
                  {findings.map((finding, idx) => (
                    <li
                      key={`${finding.tooth_fdi}-${finding.procedure_code}-${idx}`}
                      className="rounded-md border border-border bg-surface p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openToothDrawer(finding.tooth_fdi)}
                              className="clinical-num rounded border border-border-strong bg-muted-surface px-1.5 py-0.5 text-xs font-semibold text-ink-primary hover:border-brand hover:text-brand"
                            >
                              T{finding.tooth_fdi}
                            </button>
                            <StatusBadge code={finding.procedure_code} />
                            <span className="text-[11px] capitalize text-ink-muted">
                              {finding.surface}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs font-medium capitalize text-ink-primary">
                            {finding.condition}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={isReceptionist}
                          onClick={() => handleRemoveFinding(idx)}
                          aria-label={`Remove Tooth ${finding.tooth_fdi} ${finding.procedure_code}`}
                          className="rounded p-1.5 text-ink-muted hover:bg-clinical-car-bg hover:text-clinical-car-text disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="clinical-num text-ink-muted">
                            Visit {finding.visit_stage}
                          </span>
                          <span
                            className={`clinical-num inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              finding.confidence >= 0.9
                                ? "border-clinical-scl-border bg-clinical-scl-bg text-clinical-scl-text"
                                : finding.confidence >= 0.75
                                  ? "border-brand/25 bg-brand-soft text-brand"
                                  : "border-clinical-rct-border bg-clinical-rct-bg text-clinical-rct-text"
                            }`}
                          >
                            {Math.round(finding.confidence * 100)}% AI match
                          </span>
                        </div>
                        <span className="clinical-num font-semibold text-ink-primary">
                          {formatLkr(finding.fee_lkr)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Estimated total strip */}
            <div className="mt-5 border-t border-border pt-4">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Estimated Total
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    Editable on Quote screen
                  </p>
                </div>
                <p className="clinical-num text-xl font-bold text-ink-primary">
                  {formatLkr(totalLkr)}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Bottom Sticky Dark Clinical Voice Bar */}
      <VoiceCapture
        voiceState={voiceState}
        engineLabel={engineLabel}
        findingsCount={findings.length}
        lowConfidence={lowConfidence}
        samples={samples}
        selectedSampleId={selectedSampleId}
        liveTranscript={transcript}
        onSelectSampleId={setSelectedSampleId}
        onStartVoice={() => {
          ensureTimerStarted();
          setLowConfidence(false);
          setBannerMessage(null);
          setVoiceState("listening");
        }}
        onLiveTranscript={setTranscript}
        onSubmitTranscript={(text) => void runParse(text)}
        onPlaySample={handlePlaySample}
        onProceedQuote={handleProceedQuote}
        respeakTrigger={respeakTrigger}
        readOnly={isReceptionist}
      />

      {/* Manual Tooth Quick-Edit Modal */}
      {selectedTooth !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tooth-drawer-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 p-4"
        >
          <div className="clinical-card w-full max-w-md p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="tooth-drawer-title"
                  className="clinical-num text-lg font-semibold text-ink-primary"
                >
                  Tooth {selectedTooth} — Quick Edit
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Add or remove clinical findings manually.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTooth(null)}
                aria-label="Close tooth editor"
                className="flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-muted-surface hover:text-ink-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Existing findings on this tooth */}
            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Current Findings on Tooth {selectedTooth}
              </p>
              {toothFindings.length === 0 ? (
                <p className="mt-2 rounded-md border border-dashed border-border bg-muted-surface/60 px-3 py-2.5 text-xs text-ink-muted">
                  No findings recorded on Tooth {selectedTooth} yet.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {toothFindings.map(({ item, index }) => (
                    <li
                      key={`${item.procedure_code}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <StatusBadge code={item.procedure_code} />
                        <span className="truncate text-ink-primary">
                          {item.condition}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="clinical-num font-medium text-ink-secondary">
                          {formatLkr(item.fee_lkr)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFinding(index)}
                          aria-label={`Remove ${item.procedure_code}`}
                          className="rounded p-1 text-ink-muted hover:bg-clinical-car-bg hover:text-clinical-car-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Add finding form */}
            <form
              onSubmit={handleAddManualFinding}
              className="mt-5 space-y-3 border-t border-border pt-4"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Add Procedure
              </p>

              <div>
                <label
                  htmlFor="manual-proc"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Procedure (from clinic fee schedule)
                </label>
                <select
                  id="manual-proc"
                  value={manualCode}
                  onChange={(e) => {
                    const nextCode = e.target.value;
                    setManualCode(nextCode);
                    const matched = fees.find((f) => f.code === nextCode);
                    if (matched) setManualStage(matched.default_visit_stage);
                  }}
                  className="mt-1 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  {fees.map((f) => (
                    <option key={f.code} value={f.code}>
                      {f.code} — {f.name_en} ({formatLkr(f.default_fee_lkr)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="manual-surface"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Surface
                  </label>
                  <select
                    id="manual-surface"
                    value={manualSurface}
                    onChange={(e) => setManualSurface(e.target.value)}
                    className="mt-1 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm capitalize text-ink-primary focus:border-brand focus:outline-none"
                  >
                    {SURFACES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="manual-stage"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Visit Stage
                  </label>
                  <select
                    id="manual-stage"
                    value={manualStage}
                    onChange={(e) =>
                      setManualStage(Number(e.target.value) as VisitStage)
                    }
                    className="mt-1 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none"
                  >
                    <option value={1}>Visit 1 (Today)</option>
                    <option value={2}>Visit 2 (Next Week)</option>
                    <option value={3}>Visit 3 (Final)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="manual-condition"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Clinical Note (optional)
                </label>
                <input
                  id="manual-condition"
                  type="text"
                  value={manualCondition}
                  onChange={(e) => setManualCondition(e.target.value)}
                  placeholder="e.g. Deep distal caries"
                  className="mt-1 min-h-touch w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink-primary focus:border-brand focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTooth(null)}
                  className="btn-secondary"
                >
                  Done
                </button>
                <button type="submit" className="btn-primary">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add to Tooth {selectedTooth}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
