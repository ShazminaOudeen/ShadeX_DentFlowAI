import {
  CalendarCheck2,
  Pill,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import {
  getLanguageOption,
  HANDOUT_UI_STRINGS,
  type AftercareItemCopy,
} from "@/lib/i18n";
import type { LanguageCode } from "@/lib/types";

interface AftercareListProps {
  items: readonly AftercareItemCopy[];
  lang: LanguageCode;
}

function AftercareIcon({ type }: { type: AftercareItemCopy["icon"] }) {
  const cls = "h-4 w-4 shrink-0 text-handout-whatsapp";
  switch (type) {
    case "utensils":
      return <Utensils className={cls} aria-hidden="true" />;
    case "pill":
      return <Pill className={cls} aria-hidden="true" />;
    case "sparkles":
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case "calendar":
      return <CalendarCheck2 className={cls} aria-hidden="true" />;
  }
}

export function AftercareList({ items, lang }: AftercareListProps) {
  const ui = HANDOUT_UI_STRINGS[lang];
  const langMeta = getLanguageOption(lang);
  const localizedFont =
    lang === "si"
      ? "font-sinhala"
      : lang === "ta"
        ? "font-tamil"
        : "font-sans";

  return (
    <section aria-label={ui.aftercareTitle} className="mt-4">
      <div className="mb-2.5 flex flex-wrap items-baseline gap-1.5">
        <h3 className="text-sm font-bold text-slate-900">{ui.aftercareTitle}</h3>
        <span className={`text-xs text-slate-500 ${localizedFont}`}>
          ({langMeta.checklistSubtitle})
        </span>
      </div>

      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((item) => {
          const secondaryLine =
            lang === "si" ? item.si : lang === "ta" ? item.ta : null;

          return (
            <li
              key={item.id}
              className="flex items-start gap-2.5 rounded-xl border border-handout-whatsapp-border bg-handout-whatsapp-soft px-3.5 py-2.5"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/80">
                <AftercareIcon type={item.icon} />
              </span>

              <div className="min-w-0">
                <p className="text-xs font-bold leading-snug text-slate-900">
                  {item.en}
                </p>
                {secondaryLine ? (
                  <p
                    className={`mt-0.5 text-[11.5px] leading-relaxed text-handout-whatsapp-ink ${localizedFont}`}
                  >
                    {secondaryLine}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
