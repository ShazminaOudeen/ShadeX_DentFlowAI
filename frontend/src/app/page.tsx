"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  FileText,
  MessageSquare,
  Mic,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { BrandMark, ToothMark } from "@/components/BrandMark";
import { useRole } from "@/components/RoleProvider";
import {
  CLINIC_CHAIRS,
  loadClinicSession,
  saveClinicSession,
} from "@/lib/clinicState";
import type { UserRole } from "@/lib/types";

const HERO_SLIDES = [
  {
    headline: "Voice-to-charting built for busy dental operatories.",
    subcopy:
      "Hands-free chairside FDI charting, staged LKR quotes, and bilingual patient handouts for Sri Lankan private dental clinics.",
  },
  {
    headline: "Staged LKR quotes approved in under 90 seconds.",
    subcopy:
      "Verify mapped teeth side by side, split Visit 1, 2 & 3 fees clearly, and lock an itemized plan before the patient leaves the chair.",
  },
  {
    headline: "Clear handouts in Sinhala, Tamil & English.",
    subcopy:
      "Export crisp A4 PDF reports and share consent-gated WhatsApp summaries so every patient understands their care plan.",
  },
] as const;

export default function LaunchPage() {
  const { activeRole, setActiveRole } = useRole();
  const [chairId, setChairId] = useState(CLINIC_CHAIRS[0].chairId);
  const [role, setRole] = useState<UserRole>(activeRole);
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideVisible, setSlideVisible] = useState(true);

  useEffect(() => {
    const saved = loadClinicSession();
    setChairId(saved.chairId);
    setRole(activeRole);
  }, [activeRole]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let fadeTimeout: number | null = null;
    const interval = window.setInterval(() => {
      setSlideVisible(false);
      fadeTimeout = window.setTimeout(() => {
        setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
        setSlideVisible(true);
      }, 280);
    }, 4000);

    return () => {
      window.clearInterval(interval);
      if (fadeTimeout !== null) window.clearTimeout(fadeTimeout);
    };
  }, []);

  const handleSelectSlide = (index: number) => {
    if (index === activeSlide) return;
    setSlideVisible(false);
    window.setTimeout(() => {
      setActiveSlide(index);
      setSlideVisible(true);
    }, 180);
  };

  const currentHero = HERO_SLIDES[activeSlide];

  const selectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setActiveRole(nextRole);
  };

  const persistSession = () => {
    const chair =
      CLINIC_CHAIRS.find((c) => c.chairId === chairId) ?? CLINIC_CHAIRS[0];
    setActiveRole(role);
    saveClinicSession({
      clinicName: chair.clinicName,
      chairId: chair.chairId,
      role,
    });
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas lg:grid-cols-[440px_1fr]">
      {/* Left clinical brand panel */}
      <aside className="flex flex-col justify-between bg-brand px-8 py-10 text-white lg:px-10 lg:py-12">
        <div>
          <div className="flex items-center gap-3">
            <BrandMark size="md" inverted />
            <div>
              <p className="text-base font-semibold tracking-tight leading-tight">
                DentFlowAI
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-white/75">
                Chairside Clinical Copilot
              </p>
            </div>
          </div>

          <div
            className={`mt-12 min-h-[196px] transition-opacity duration-300 ${
              slideVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <h1 className="text-3xl font-bold leading-[1.12] tracking-tight sm:text-[38px]">
              {currentHero.headline}
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
              {currentHero.subcopy}
            </p>
          </div>

          <ul className="mt-6 space-y-2.5">
            <li>
              <button
                type="button"
                onClick={() => handleSelectSlide(0)}
                className={`inline-flex w-full max-w-xs items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-left text-sm font-medium text-white transition-colors ${
                  activeSlide === 0
                    ? "border-white/45 bg-white/20"
                    : "border-white/15 bg-white/10 hover:bg-white/15"
                }`}
              >
                <Mic className="h-4 w-4 shrink-0 text-white/90" aria-hidden="true" />
                <span>Glove-Free Voice FDI Charting</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => handleSelectSlide(1)}
                className={`inline-flex w-full max-w-xs items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-left text-sm font-medium text-white transition-colors ${
                  activeSlide === 1
                    ? "border-white/45 bg-white/20"
                    : "border-white/15 bg-white/10 hover:bg-white/15"
                }`}
              >
                <ToothMark className="h-4 w-4 shrink-0 text-white/90" />
                <span>Visual Tooth Reports</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => handleSelectSlide(2)}
                className={`inline-flex w-full max-w-xs items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-left text-sm font-medium text-white transition-colors ${
                  activeSlide === 2
                    ? "border-white/45 bg-white/20"
                    : "border-white/15 bg-white/10 hover:bg-white/15"
                }`}
              >
                <MessageSquare
                  className="h-4 w-4 shrink-0 text-white/90"
                  aria-hidden="true"
                />
                <span>Sinhala / Tamil / English Summaries</span>
              </button>
            </li>
          </ul>

          {/* Compact 3-step workflow mini-strip */}
          <div className="mt-8 border-t border-white/15 pt-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/60">
              How it works in 3 steps
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-white/90">
              <span className="rounded bg-white/15 px-2 py-1">1. Voice Chart</span>
              <span className="text-white/50" aria-hidden="true">→</span>
              <span className="rounded bg-white/15 px-2 py-1">2. Staged LKR Quote</span>
              <span className="text-white/50" aria-hidden="true">→</span>
              <span className="rounded bg-white/15 px-2 py-1">3. Bilingual Pass</span>
            </div>
          </div>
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
                onClick={() => selectRole("dentist")}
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
                onClick={() => selectRole("receptionist")}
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

          {/* Primary CTAs (prefetched <Link> for instant navigation) */}
          <div className="mt-6 space-y-2.5">
            <Link
              href="/queue"
              prefetch={true}
              onClick={persistSession}
              className="btn-primary w-full transition-all active:scale-[0.98]"
            >
              <span>Enter Clinic Workspace (1-Click Demo)</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href={role === "receptionist" ? "/handout/p_001" : "/chart/p_001"}
              prefetch={true}
              onClick={persistSession}
              className="btn-secondary w-full border-brand/40 text-brand transition-all hover:bg-brand-soft active:scale-[0.98]"
            >
              {role === "receptionist" ? (
                <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {role === "receptionist"
                  ? "Jump to Patient Handout Demo"
                  : "Jump Directly to Live Voice Chart Demo"}
              </span>
            </Link>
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
