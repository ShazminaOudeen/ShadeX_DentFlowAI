import { HANDOUT_UI_STRINGS } from "@/lib/i18n";
import { formatLkr, type VisitRoadmapGroup } from "@/lib/handout";
import type { LanguageCode } from "@/lib/types";

interface CostRoadmapProps {
  visitGroups: readonly VisitRoadmapGroup[];
  followUpShortDate: string;
  adjustmentLkr: number;
  totalLkr: number;
  lang: LanguageCode;
}

export function CostRoadmap({
  visitGroups,
  followUpShortDate,
  adjustmentLkr,
  totalLkr,
  lang,
}: CostRoadmapProps) {
  const ui = HANDOUT_UI_STRINGS[lang];
  const localizedFont =
    lang === "si"
      ? "font-sinhala"
      : lang === "ta"
        ? "font-tamil"
        : "font-sans";

  return (
    <section
      aria-label="Itemized LKR treatment roadmap"
      className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
    >
      <div>
        {/* Card header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">
            {ui.roadmapTitle(visitGroups.length)}
          </h3>
          <span className="clinical-num text-xs font-semibold text-handout-teal">
            {ui.visitsCountLabel(visitGroups.length)}
          </span>
        </div>

        {/* Visit 1 / 2 / 3 blocks + itemized LKR table */}
        <div className="divide-y divide-slate-100">
          {visitGroups.map((group) => {
            const stagePrefix = ui.visitStagePrefix(
              group.stage,
              followUpShortDate
            );
            const localizedSummary =
              lang === "si"
                ? group.summaryTitleSi
                : lang === "ta"
                  ? group.summaryTitleTa
                  : null;

            return (
              <div key={group.stage} className="py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 sm:text-[13px]">
                      {stagePrefix.primary}:{" "}
                      <span className="font-semibold text-slate-800">
                        {group.summaryTitleEn}
                      </span>
                    </p>
                    {lang !== "en" && stagePrefix.secondary ? (
                      <p
                        className={`mt-0.5 text-[11px] leading-snug text-slate-500 ${localizedFont}`}
                      >
                        {stagePrefix.secondary}: {localizedSummary}
                      </p>
                    ) : null}
                  </div>

                  <span className="clinical-num shrink-0 text-xs font-bold text-slate-900 sm:text-[13px]">
                    {formatLkr(group.subtotalLkr)}
                  </span>
                </div>

                {/* Itemized procedure fee table for this visit */}
                <table className="mt-2 w-full border-collapse text-left text-[11px]">
                  <thead className="sr-only">
                    <tr>
                      <th scope="col">Tooth</th>
                      <th scope="col">Procedure</th>
                      <th scope="col">Fee (LKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {group.items.map((item) => {
                      const subLabel =
                        lang === "si"
                          ? item.plainSi
                          : lang === "ta"
                            ? item.plainTa
                            : null;

                      return (
                        <tr key={item.id} className="text-slate-600">
                          <td className="clinical-num w-14 py-1 pr-2 align-top font-semibold text-slate-500">
                            #{item.toothFdi}
                          </td>
                          <td className="py-1 pr-2 align-top">
                            <span className="font-semibold text-slate-700">
                              {item.code}
                            </span>{" "}
                            <span>— {item.plainEn}</span>
                            {subLabel ? (
                              <span
                                className={`block text-[10.5px] text-slate-500 ${localizedFont}`}
                              >
                                {subLabel}
                              </span>
                            ) : null}
                          </td>
                          <td className="clinical-num py-1 text-right align-top font-medium whitespace-nowrap text-slate-700">
                            {formatLkr(item.feeLkr)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional adjustment + Total Estimated Plan */}
      <div className="mt-2 border-t border-slate-200 pt-3.5">
        {adjustmentLkr !== 0 ? (
          <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
            <span>{ui.adjustmentLabel}</span>
            <span className="clinical-num font-semibold text-handout-teal">
              {formatLkr(adjustmentLkr)}
            </span>
          </div>
        ) : null}

        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {ui.totalPlanLabel}
            </p>
            {ui.totalPlanSubLabel ? (
              <p className={`text-[11px] text-slate-500 ${localizedFont}`}>
                {ui.totalPlanSubLabel}
              </p>
            ) : null}
          </div>

          <p className="clinical-num text-xl font-extrabold tracking-tight text-handout-teal sm:text-2xl">
            {formatLkr(totalLkr)}
          </p>
        </div>
      </div>
    </section>
  );
}
