"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, MapPin } from "lucide-react";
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

  const resolvedSeconds =
    timerSeconds !== undefined ? timerSeconds : timer.elapsedSeconds;
  const resolvedStopped =
    timerStopped !== undefined ? timerStopped : timer.isStopped;

  const navItems = [
    { label: "Queue", href: "/queue", match: "/queue" },
    { label: "Chart", href: `/chart/${patientId}`, match: "/chart" },
    { label: "Quote", href: `/quote/${patientId}`, match: "/quote" },
    { label: "Handout", href: `/handout/${patientId}`, match: "/handout" },
    { label: "Follow-Up", href: "/follow-up", match: "/follow-up" },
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
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4">
          {/* Left: Wordmark & Chair badge */}
          <div className="flex min-w-0 shrink-0 items-center gap-2.5">
            <Link
              href="/"
              className="flex min-h-touch items-center gap-2 rounded-md px-1 text-sm font-semibold tracking-tight text-ink-primary hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm bg-brand"
                aria-hidden="true"
              />
              <span className="truncate">{clinicName}</span>
            </Link>

            <Link
              href="/"
              title="Change chair or role"
              className="hidden items-center gap-1 rounded-md border border-border bg-muted-surface px-2 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-brand-soft hover:text-brand sm:inline-flex"
            >
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="clinical-num whitespace-nowrap">{chairLabel}</span>
            </Link>
          </div>

          {/* Center: Compact clinical route tabs */}
          {!hideNavTabs ? (
            <nav
              aria-label="Clinical workflow"
              className="flex items-center gap-1 overflow-x-auto py-1"
            >
              {navItems.map((item) => {
                const isActive =
                  pathname === item.match ||
                  pathname.startsWith(`${item.match}/`);

                return (
                  <Link
                    key={item.match}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex h-9 shrink-0 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 ${
                      isActive
                        ? "bg-brand-soft text-brand"
                        : "text-ink-secondary hover:bg-muted-surface hover:text-ink-primary"
                    }`}
                  >
                    {item.label}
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
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${timerTone}`}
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
