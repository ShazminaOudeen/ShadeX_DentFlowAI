"use client";

import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";

interface ReadOnlyRoleBannerProps {
  patientId: string;
}

export function ReadOnlyRoleBanner({ patientId }: ReadOnlyRoleBannerProps) {
  return (
    <div
      role="status"
      className="flex flex-col justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5 sm:items-center">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 sm:mt-0" aria-hidden="true" />
        <p className="text-xs font-medium leading-relaxed sm:text-sm">
          <span className="font-semibold">Receptionist Mode</span> — Voice charting
          and fee edits are restricted to the Dentist.
        </p>
      </div>

      <Link
        href={`/handout/${patientId}`}
        prefetch={true}
        className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-900 transition-all hover:bg-amber-100 active:scale-[0.98]"
      >
        <span>View Handout</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </Link>
    </div>
  );
}
