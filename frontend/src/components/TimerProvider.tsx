"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const STORAGE_KEY = "dentflow_chairside_timer_v1";
const MAX_STALE_SECONDS = 1800;

interface PersistedTimerState {
  patientId: string | null;
  startedAtMs: number | null;
  elapsedSeconds: number | null;
  isStopped: boolean;
}

const EMPTY_PERSISTED: PersistedTimerState = {
  patientId: null,
  startedAtMs: null,
  elapsedSeconds: null,
  isStopped: false,
};

function computeElapsed(startedAtMs: number): number {
  return Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
}

function readPersistedTimer(): PersistedTimerState {
  if (typeof window === "undefined") return EMPTY_PERSISTED;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
    const patientId =
      typeof parsed.patientId === "string" && parsed.patientId.trim()
        ? parsed.patientId
        : null;
    const startedAtMs =
      typeof parsed.startedAtMs === "number" && Number.isFinite(parsed.startedAtMs)
        ? parsed.startedAtMs
        : null;
    const elapsedSeconds =
      typeof parsed.elapsedSeconds === "number" &&
      Number.isFinite(parsed.elapsedSeconds) &&
      parsed.elapsedSeconds >= 0
        ? Math.floor(parsed.elapsedSeconds)
        : null;
    const isStopped = Boolean(parsed.isStopped);
    return { patientId, startedAtMs, elapsedSeconds, isStopped };
  } catch {
    return EMPTY_PERSISTED;
  }
}

function writePersistedTimer(state: PersistedTimerState): void {
  if (typeof window === "undefined") return;
  try {
    if (
      state.startedAtMs === null &&
      state.elapsedSeconds === null &&
      !state.isStopped
    ) {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export interface ChairsideTimerContextValue {
  /** Patient ID currently associated with this timer (null when idle) */
  patientId: string | null;
  /** Elapsed seconds since Voice Start (null when timer is idle) */
  elapsedSeconds: number | null;
  /** True while counting up between Voice Start (Screen 2) and Quote Approved (Screen 3) */
  isRunning: boolean;
  /** True once stop() has been called on quote approval */
  isStopped: boolean;
  /** Start the timer from 0s (or keep running if already active for same patient unless restart=true) */
  start: (restart?: boolean, forPatientId?: string) => void;
  /** Reset timer to idle when switching to a different patient */
  syncPatient: (nextPatientId: string) => void;
  /** Stop the timer, freeze elapsed seconds, and return the final count */
  stop: (fallbackSeconds?: number, forPatientId?: string) => number | null;
  /** Resume a previously stopped timer (e.g. if quote approval API fails) */
  resume: () => void;
  /** Clear the timer back to idle ("≤90s") */
  reset: () => void;
}

const ChairsideTimerContext = createContext<ChairsideTimerContextValue | null>(
  null
);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedTimerState>(EMPTY_PERSISTED);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate after mount so SSR and initial client render match.
  // Clear abandoned timers older than 30 min so stale tabs never pollute KPI averages.
  useEffect(() => {
    const saved = readPersistedTimer();
    if (saved.startedAtMs !== null && !saved.isStopped) {
      const elapsed = computeElapsed(saved.startedAtMs);
      if (elapsed > MAX_STALE_SECONDS) {
        writePersistedTimer(EMPTY_PERSISTED);
        setState(EMPTY_PERSISTED);
      } else {
        setState({
          patientId: saved.patientId,
          startedAtMs: saved.startedAtMs,
          elapsedSeconds: elapsed,
          isStopped: false,
        });
      }
    } else {
      setState(saved);
    }
    setHydrated(true);
  }, []);

  const isRunning = state.startedAtMs !== null && !state.isStopped;

  // Tick every second while running using wall-clock timestamp so navigation/refresh stay accurate.
  useEffect(() => {
    if (!hydrated || !isRunning || state.startedAtMs === null) return;
    const startMs = state.startedAtMs;

    const tick = () => {
      setState((prev) => {
        if (prev.isStopped || prev.startedAtMs !== startMs) return prev;
        const nextElapsed = computeElapsed(startMs);
        if (prev.elapsedSeconds === nextElapsed) return prev;
        return { ...prev, elapsedSeconds: nextElapsed };
      });
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [hydrated, isRunning, state.startedAtMs]);

  const start = useCallback((restart = false, forPatientId?: string) => {
    setState((prev) => {
      const samePatient =
        !forPatientId || !prev.patientId || prev.patientId === forPatientId;
      if (!restart && samePatient && prev.startedAtMs !== null && !prev.isStopped) {
        return prev;
      }
      const next: PersistedTimerState = {
        patientId: forPatientId ?? prev.patientId,
        startedAtMs: Date.now(),
        elapsedSeconds: 0,
        isStopped: false,
      };
      writePersistedTimer(next);
      return next;
    });
  }, []);

  const syncPatient = useCallback((nextPatientId: string) => {
    setState((prev) => {
      if (!prev.patientId || prev.patientId === nextPatientId) return prev;
      writePersistedTimer(EMPTY_PERSISTED);
      return EMPTY_PERSISTED;
    });
  }, []);

  const stop = useCallback(
    (fallbackSeconds?: number, forPatientId?: string): number | null => {
      let finalSeconds: number | null = null;
      setState((prev) => {
        if (prev.isStopped && (!forPatientId || prev.patientId === forPatientId)) {
          finalSeconds = prev.elapsedSeconds;
          return prev;
        }
        if (prev.startedAtMs === null) {
          finalSeconds =
            typeof fallbackSeconds === "number" && Number.isFinite(fallbackSeconds)
              ? Math.max(0, Math.floor(fallbackSeconds))
              : prev.elapsedSeconds;
          if (finalSeconds === null) return prev;
          const next: PersistedTimerState = {
            patientId: forPatientId ?? prev.patientId,
            startedAtMs: null,
            elapsedSeconds: finalSeconds,
            isStopped: true,
          };
          writePersistedTimer(next);
          return next;
        }
        finalSeconds = computeElapsed(prev.startedAtMs);
        const next: PersistedTimerState = {
          patientId: forPatientId ?? prev.patientId,
          startedAtMs: prev.startedAtMs,
          elapsedSeconds: finalSeconds,
          isStopped: true,
        };
        writePersistedTimer(next);
        return next;
      });
      return finalSeconds;
    },
    []
  );

  const resume = useCallback(() => {
    setState((prev) => {
      if (!prev.isStopped) return prev;
      const startedAtMs =
        prev.startedAtMs ??
        (prev.elapsedSeconds !== null
          ? Date.now() - prev.elapsedSeconds * 1000
          : Date.now());
      const next: PersistedTimerState = {
        patientId: prev.patientId,
        startedAtMs,
        elapsedSeconds: computeElapsed(startedAtMs),
        isStopped: false,
      };
      writePersistedTimer(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    writePersistedTimer(EMPTY_PERSISTED);
    setState(EMPTY_PERSISTED);
  }, []);

  const value = useMemo<ChairsideTimerContextValue>(
    () => ({
      patientId: state.patientId,
      elapsedSeconds: state.elapsedSeconds,
      isRunning,
      isStopped: state.isStopped,
      start,
      syncPatient,
      stop,
      resume,
      reset,
    }),
    [state.patientId, state.elapsedSeconds, isRunning, state.isStopped, start, syncPatient, stop, resume, reset]
  );

  return (
    <ChairsideTimerContext.Provider value={value}>
      {children}
    </ChairsideTimerContext.Provider>
  );
}

export function useChairsideTimer(): ChairsideTimerContextValue {
  const ctx = useContext(ChairsideTimerContext);
  if (!ctx) {
    throw new Error("useChairsideTimer must be used within a <TimerProvider>.");
  }
  return ctx;
}
