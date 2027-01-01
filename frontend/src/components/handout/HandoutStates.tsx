import Link from "next/link";
import { AlertCircle, ArrowLeft, FileText } from "lucide-react";

export function HandoutLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading patient handout"
      className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1220px] animate-pulse space-y-6">
        <div className="h-20 rounded-2xl border border-slate-200 bg-white p-4" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[640px] rounded-2xl border-2 border-dashed border-handout-frame bg-white/80 lg:col-span-8" />
          <div className="h-[460px] rounded-2xl border border-slate-200 bg-white lg:col-span-4" />
        </div>
      </div>
    </div>
  );
}

interface HandoutNotFoundStateProps {
  patientId: string;
}

export function HandoutNotFoundState({ patientId }: HandoutNotFoundStateProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertCircle className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">
          Patient Record Not Found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          We could not find a patient handout for ID{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
            {patientId}
          </code>
          . Select an active patient from the clinic queue or open the seeded
          demo handout.
        </p>

        <div className="mt-6 space-y-2.5">
          <Link
            href="/handout/p_001"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-handout-teal px-4 text-sm font-bold text-white transition-colors hover:bg-handout-teal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-teal/40"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Open Demo Handout (Kasun Perera · p_001)</span>
          </Link>

          <Link
            href="/queue"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-handout-teal/30"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Clinic Queue</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
