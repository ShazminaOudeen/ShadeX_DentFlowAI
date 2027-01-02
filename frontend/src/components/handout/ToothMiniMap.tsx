import { StatusBadge, type BadgeTone } from "@/components/StatusBadge";
import { HANDOUT_UI_STRINGS } from "@/lib/i18n";
import type { GroupedToothSummary } from "@/lib/handout";
import type { LanguageCode } from "@/lib/types";

const UPPER_ARCH_FDI: readonly number[] = [
  18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28,
];

const LOWER_ARCH_FDI: readonly number[] = [
  48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
];

const CATEGORY_TILE_CLASS: Record<
  "priority" | "restorative" | "preventive",
  string
> = {
  priority: "border-handout-priority bg-handout-priority text-white font-bold",
  restorative:
    "border-handout-restorative bg-handout-restorative text-white font-bold",
  preventive:
    "border-handout-preventive bg-handout-preventive text-white font-bold",
};

const CATEGORY_PILL_CLASS: Record<
  "priority" | "restorative" | "preventive",
  string
> = {
  priority: "bg-handout-priority text-white",
  restorative: "bg-handout-restorative text-white",
  preventive: "bg-handout-teal text-white",
};

const CATEGORY_TO_BADGE_TONE: Record<
  "priority" | "restorative" | "preventive",
  BadgeTone
> = {
  priority: "rct",
  restorative: "car",
  preventive: "scl",
};

interface ToothMiniMapProps {
  toothGroups: readonly GroupedToothSummary[];
  totalFindingsCount: number;
  lang: LanguageCode;
}

export function ToothMiniMap({
  toothGroups,
  totalFindingsCount,
  lang,
}: ToothMiniMapProps) {
  const ui = HANDOUT_UI_STRINGS[lang];
  const highlightedMap = new Map<
    number,
    "priority" | "restorative" | "preventive"
  >();
  for (const group of toothGroups) {
    highlightedMap.set(group.toothFdi, group.category);
  }

  const renderArchRow = (arch: readonly number[], label: string) => (
    <div
      role="list"
      aria-label={label}
      className="grid grid-cols-16 gap-0.5"
      style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}
    >
      {arch.map((fdi) => {
        const category = highlightedMap.get(fdi);
        const tileTone = category
          ? CATEGORY_TILE_CLASS[category]
          : "border-slate-200 bg-white text-slate-600 font-medium";

        return (
          <div
            key={fdi}
            role="listitem"
            data-pdf-tile="true"
            aria-label={
              category
                ? `Tooth ${fdi} — ${ui.categoryLabels[category]}`
                : `Tooth ${fdi}`
            }
            className={`clinical-num flex h-6 items-center justify-center rounded-[3px] border text-[9.5px] leading-none select-none ${tileTone}`}
          >
            {fdi}
          </div>
        );
      })}
    </div>
  );

  return (
    <section
      aria-label={ui.chartTitle}
      className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5"
    >
      {/* Header strip */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
          {ui.chartTitle}
        </h3>
        <span className="clinical-num text-xs font-semibold text-handout-teal">
          {ui.findingsUnit(totalFindingsCount)}
        </span>
      </div>

      {/* Read-only 32-tooth FDI chart */}
      <div className="space-y-1 rounded-lg border border-slate-200/80 bg-white p-2">
        {renderArchRow(UPPER_ARCH_FDI, "Upper dental arch (18 to 28)")}
        {renderArchRow(LOWER_ARCH_FDI, "Lower dental arch (48 to 38)")}
      </div>

      {/* Grouped tooth cards with plain-language clinical codes */}
      <div className="mt-3 space-y-2.5">
        {toothGroups.map((group) => {
          const localizedScriptClass =
            lang === "si"
              ? "font-sinhala"
              : lang === "ta"
                ? "font-tamil"
                : "font-sans";

          const localizedCondition =
            lang === "si"
              ? group.conditionSi
              : lang === "ta"
                ? group.conditionTa
                : null;

          const localizedProcNames =
            lang === "si"
              ? group.procedures.map((p) => p.translation.name_si).join(" · ")
              : lang === "ta"
                ? group.procedures.map((p) => p.translation.name_ta).join(" · ")
                : null;

          return (
            <article
              key={group.toothFdi}
              className="rounded-xl border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="clinical-num text-xs font-bold text-slate-900 sm:text-[13px]">
                  Tooth {group.toothFdi} ({group.shortCode})
                </h4>
                <span
                  data-pdf-pill="true"
                  className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold leading-none tracking-wide whitespace-nowrap ${CATEGORY_PILL_CLASS[group.category]}`}
                >
                  {ui.categoryLabels[group.category]}
                </span>
              </div>

              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {group.conditionEn} →{" "}
                <span className="font-medium text-slate-800">
                  {group.procedures
                    .map((p) => p.translation.name_en)
                    .join(" & ")}
                </span>
              </p>

              {/* Explicit clinical code + plain-language label badges (M5.3) */}
              <div data-pdf-badges="true" className="mt-2 flex flex-wrap gap-1.5">
                {group.procedures.map(({ finding, translation }, idx) => (
                  <div
                    key={`${finding.tooth_fdi}_${translation.code}_${idx}`}
                    className="inline-flex flex-wrap items-center gap-1.5"
                  >
                    <StatusBadge
                      code={`${translation.code} — ${translation.name_en}`}
                      tone={CATEGORY_TO_BADGE_TONE[translation.category]}
                    />
                  </div>
                ))}
              </div>

              {lang !== "en" && localizedCondition ? (
                <p
                  className={`mt-2 border-t border-slate-100 pt-1.5 text-[11px] leading-relaxed text-slate-500 ${localizedScriptClass}`}
                >
                  {ui.toothNumberPrefix(group.toothFdi)} — {localizedCondition}
                  {localizedProcNames ? ` · ${localizedProcNames}` : ""}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
