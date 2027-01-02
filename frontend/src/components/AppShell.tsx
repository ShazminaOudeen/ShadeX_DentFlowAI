"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, Lock, MapPin, Stethoscope, UserRound } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { useRole } from "@/components/RoleProvider";
import { useChairsideTimer } from "@/components/TimerProvider";

interface AppShellProps {
  children: React.ReactNode;
  clinicName?: string;
  chairLabel?: string;
  /** Active patient ID used for Chart / Quote / Handout tab links */
  patientId?: string;
  /** Elapsed chairside seconds (null/undefined shows idle "≤90s target") */
  timerSeconds?: number | null;
  /** Set true once quote is approved to show locked completion state */
  timerStopped?: boolean;
  /** Hide clinic workflow tabs (useful for read-only patient view or launch) */
  hideNavTabs?: boolean;
}

export function AppShell({
  children,
  clinicName = "DentFlow AI",
  chairLabel = "Chair 01",
  patientId = "p_001",
  timerSeconds,
  timerStopped,
  hideNavTabs = false,
}: AppShellProps) {
  const pathname = usePathname();
  const timer = useChairsideTimer();
  const { activeRole, isReceptionist, setActiveRole } = useRole();

  const resolvedSeconds =
    timerSeconds !== undefined ? timerSeconds : timer.elapsedSeconds;
  const resolvedStopped =
    timerStopped !== undefined ? timerStopped : timer.isStopped;

  const navItems = [
    { label: "Queue", href: "/queue", match: "/queue", restrictedForReceptionist: false },
    { label: "Chart", href: `/chart/${patientId}`, match: "/chart", restrictedForReceptionist: true },
    { label: "Quote", href: `/quote/${patientId}`, match: "/quote", restrictedForReceptionist: true },
    { label: "Handout", href: `/handout/${patientId}`, match: "/handout", restrictedForReceptionist: false },
    { label: "Follow-Up", href: "/follow-up", match: "/follow-up", restrictedForReceptionist: false },
    { label: "Fees", href: "/fees", match: "/fees", restrictedForReceptionist: true },
  ];

  const hasElapsed = typeof resolvedSeconds === "number" && resolvedSeconds >= 0;
  const overTarget = hasElapsed && resolvedSeconds > 90;

  const timerTone = overTarget
    ? "bg-clinical-rct-bg text-clinical-rct-text border-clinical-rct-border"
    : resolvedStopped && hasElapsed
      ? "bg-clinical-scl-bg text-clinical-scl-text border-clinical-scl-border"
      : hasElapsed
        ? "bg-brand-soft text-brand border-brand/20"
        : "bg-muted-surface text-ink-secondary border-border";

  const timerLabel = hasElapsed
    ? resolvedStopped
      ? `${resolvedSeconds}s done`
      : `${resolvedSeconds}s / 90s`
    : "≤90s";

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <header className="no-print fixed inset-x-0 top-0 z-40 h-14 border-b border-border bg-surface">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
          {/* Left: Wordmark, Chair badge & 1-click Role switcher */}
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            <Link
              href="/"
              prefetch={true}
              className="flex min-h-touch items-center gap-2 rounded-md px-1 text-sm font-semibold tracking-tight text-ink-primary transition-colors hover:text-brand active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
            >
              <BrandMark size="sm" />
              <span className="hidden max-w-[180px] truncate xl:inline">
                {clinicName}
              </span>
              <span className="xl:hidden">DentFlowAI</span>
            </Link>

            <Link
              href="/"
              prefetch={true}
              title="Change chair"
              className="hidden items-center gap-1 rounded-md border border-border bg-muted-surface px-2 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-brand-soft hover:text-brand md:inline-flex"
            >
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="clinical-num whitespace-nowrap">{chairLabel}</span>
            </Link>

            {/* 1-click Dentist | Receptionist switcher pill */}
            <div
              role="radiogroup"
              aria-label="Active workspace role"
              className="inline-flex shrink-0 items-center rounded-md border border-border bg-muted-surface p-0.5 text-[11px] font-medium"
            >
              <button
                type="button"
                role="radio"
                aria-checked={activeRole === "dentist"}
                onClick={() => setActiveRole("dentist")}
                title="Switch to Dentist mode (full charting & quoting access)"
                className={`inline-flex h-7 items-center gap-1 rounded px-2 whitespace-nowrap transition-all active:scale-[0.98] ${
                  activeRole === "dentist"
                    ? "bg-brand text-white shadow-sm"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <Stethoscope className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Dentist</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={activeRole === "receptionist"}
                onClick={() => setActiveRole("receptionist")}
                title="Switch to Receptionist mode (walk-in, handouts & follow-up)"
                className={`inline-flex h-7 items-center gap-1 rounded px-2 whitespace-nowrap transition-all active:scale-[0.98] ${
                  activeRole === "receptionist"
                    ? "bg-brand text-white shadow-sm"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <UserRound className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Receptionist</span>
              </button>
            </div>
          </div>

          {/* Center: Compact clinical route tabs (prefetched <Link>) */}
          {!hideNavTabs ? (
            <nav
              aria-label="Clinical workflow"
              className="flex items-center gap-1 overflow-x-auto py-1"
            >
              {navItems.map((item) => {
                const isActive =
                  pathname === item.match ||
                  pathname.startsWith(`${item.match}/`);
                const locked = isReceptionist && item.restrictedForReceptionist;

                return (
                  <Link
                    key={item.match}
                    href={item.href}
                    prefetch={true}
                    aria-current={isActive ? "page" : undefined}
                    title={
                      locked
                        ? "Restricted to Dentist — view read-only notice"
                        : undefined
                    }
                    className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-all active:scale-[0.98] sm:px-3 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 ${
                      locked
                        ? isActive
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "text-ink-muted/75 hover:bg-muted-surface hover:text-ink-secondary"
                        : isActive
                          ? "bg-brand-soft text-brand"
                          : "text-ink-secondary hover:bg-muted-surface hover:text-ink-primary"
                    }`}
                  >
                    {locked ? (
                      <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    ) : null}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : (
            <div className="flex-1" />
          )}

          {/* Right: Chairside ≤90s KPI timer pill */}
          <div
            role="status"
            aria-label={`Chairside timer: ${timerLabel}`}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium whitespace-nowrap sm:px-2.5 ${timerTone}`}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="clinical-num">{timerLabel}</span>
          </div>
        </div>
      </header>

      {/* Main content offset by fixed 56px header height (resets for print) */}
      <main className="mx-auto max-w-[1280px] px-4 pb-10 pt-[72px] print:max-w-none print:p-0">
        {children}
      </main>
    </div>
  );
}
