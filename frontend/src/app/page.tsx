"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  MessageSquare,
  Mic,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import {
  CLINIC_CHAIRS,
  loadClinicSession,
  saveClinicSession,
} from "@/lib/clinicState";
import type { UserRole } from "@/lib/types";

function ToothMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 5.5c-1.5-1.5-4.5-2-6.2-.2C4.2 7 4.4 10 5.3 12.6c.8 2.4 1.2 6.4 2.8 6.4 1.2 0 1.4-2.8 2.4-4.2.5-.7 2.5-.7 3 0 1 1.4 1.2 4.2 2.4 4.2 1.6 0 2-4 2.8-6.4.9-2.6 1.1-5.6-.5-7.3-1.7-1.8-4.7-1.3-6.2.2Z" />
    </svg>
  );
}

export default function LaunchPage() {
  const router = useRouter();
  const [chairId, setChairId] = useState(CLINIC_CHAIRS[0].chairId);
  const [role, setRole] = useState<UserRole>("dentist");

  useEffect(() => {
    const saved = loadClinicSession();
    setChairId(saved.chairId);
    setRole(saved.role);
  }, []);

  const persistAndGo = (href: string) => {
    const chair =
      CLINIC_CHAIRS.find((c) => c.chairId === chairId) ?? CLINIC_CHAIRS[0];
    saveClinicSession({
      clinicName: chair.clinicName,
      chairId: chair.chairId,
      role,
    });
    router.push(href);
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas lg:grid-cols-[440px_1fr]">
      {/* Left clinical brand panel */}
      <aside className="flex flex-col justify-between bg-brand px-8 py-10 text-white lg:px-10 lg:py-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-white/25 bg-white/10">
              <ToothMark className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight leading-tight">
                DentFlow AI
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-white/75">
                Chairside Clinical Copilot
              </p>
            </div>
          </div>

          <h1 className="mt-12 text-3xl font-bold leading-[1.12] tracking-tight sm:text-[38px]">
            Voice-to-charting built for busy dental operatories.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
            Hands-free chairside FDI charting, staged LKR quotes, and bilingual
            patient handouts for Sri Lankan private dental clinics.
          </p>

          <ul className="mt-8 space-y-2.5">
            <li className="inline-flex w-full max-w-xs items-center gap-2.5 rounded-md border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm font-medium text-white">
              <Mic className="h-4 w-4 shrink-0 text-white/90" aria-hidden="true" />
              <span>Glove-Free Voice FDI Charting</span>
            </li>
            <li className="inline-flex w-full max-w-xs items-center gap-2.5 rounded-md border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm font-medium text-white">
              <ToothMark className="h-4 w-4 shrink-0 text-white/90" />
              <span>Visual Tooth Reports</span>
            </li>
            <li className="inline-flex w-full max-w-xs items-center gap-2.5 rounded-md border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm font-medium text-white">
              <MessageSquare
                className="h-4 w-4 shrink-0 text-white/90"
                aria-hidden="true"
              />
              <span>Sinhala / Tamil / English Summaries</span>
            </li>
          </ul>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/20 pt-5 text-[11px] font-medium uppercase tracking-wider text-white/75">
          <span>SparkX &apos;26 &middot; Team ShadeX</span>
          <span>WCAG AA High-Contrast</span>
        </div>
      </aside>

      {/* Right launch session card */}
      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="clinical-card w-full max-w-[460px] p-7 sm:p-8">
          <h2 className="text-xl font-semibold tracking-tight text-ink-primary">
            Launch Clinic Session
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Select your operatory chair and role to start without typing a
            password.
          </p>

          {/* Chair selector */}
          <div className="mt-6">
            <label
              htmlFor="chair-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
            >
              Clinic &amp; Operatory Chair
            </label>
            <div className="relative mt-2">
              <select
                id="chair-select"
                value={chairId}
                onChange={(e) => setChairId(e.target.value)}
                className="min-h-touch w-full appearance-none rounded-md border border-border-strong bg-surface px-3.5 pr-10 text-sm font-medium text-ink-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {CLINIC_CHAIRS.map((chair) => (
                  <option key={chair.chairId} value={chair.chairId}>
                    {chair.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Role toggle */}
          <div className="mt-6">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Active Role
            </span>
            <div
              role="radiogroup"
              aria-label="Active role"
              className="mt-2 grid grid-cols-2 gap-1 rounded-md border border-border bg-muted-surface p-1"
            >
              <button
                type="button"
                role="radio"
                aria-checked={role === "dentist"}
                onClick={() => setRole("dentist")}
                className={`inline-flex min-h-touch items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${
                  role === "dentist"
                    ? "bg-brand text-white"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <Stethoscope className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Dentist</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={role === "receptionist"}
                onClick={() => setRole("receptionist")}
                className={`inline-flex min-h-touch items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${
                  role === "receptionist"
                    ? "bg-brand text-white"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Receptionist</span>
              </button>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
              {role === "dentist"
                ? "Opens the patient queue with hands-free voice FDI charting and LKR treatment planning enabled."
                : "Opens the patient queue focused on walk-in intake, bilingual handouts, and follow-up tracking."}
            </p>
          </div>

          {/* Primary CTAs */}
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => persistAndGo("/queue")}
              className="btn-primary w-full"
            >
              <span>Enter Clinic Workspace (1-Click Demo)</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => persistAndGo("/chart/p_001")}
              className="btn-secondary w-full border-brand/40 text-brand hover:bg-brand-soft"
            >
              <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Jump Directly to Live Voice Chart Demo</span>
            </button>
          </div>

          {/* Honest mock data notice (SparkX '26 Round 4 compliance) */}
          <div className="mt-6 flex items-start gap-2.5 border-t border-border pt-4 text-xs leading-relaxed text-ink-muted">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <span>
              Demo uses anonymised mock patient records (e.g.{" "}
              <span className="font-medium text-ink-secondary">Kasun Perera</span>
              ) in compliance with SparkX &apos;26 data protection guidelines.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
