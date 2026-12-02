// Shared pieces for the GIEE newsroom (/giee/news and its articles).
import { useTranslation } from "next-i18next/pages";
import type { NewsAuthor, NewsItem } from "../utils/gieeNews";

/** The v3 button hover: lift, and the big corner swaps sides. */
export const btnHover =
  "transition-[transform,border-radius] duration-300 ease-giee hover:-translate-y-[2px] hover:!rounded-[26px_10px_26px_26px] motion-reduce:hover:translate-y-0";

/** The v3 text link: an underline that draws in on hover. */
export const linkUnderline =
  "bg-[length:0%_1.5px] bg-left-bottom bg-no-repeat [background-image:linear-gradient(currentColor,currentColor)] transition-[background-size] duration-300 ease-giee hover:bg-[length:100%_1.5px]";

/** "September 27, 2026", or "April 2026" for a month-only date. */
export function formatNewsDate(date: string, locale?: string) {
  const monthOnly = /^\d{4}-\d{2}$/.test(date);
  return new Intl.DateTimeFormat(locale, {
    ...(monthOnly ? { month: "long", year: "numeric" } : { dateStyle: "long" }),
    timeZone: "UTC",
  }).format(new Date(`${monthOnly ? `${date}-01` : date}T00:00:00Z`));
}

/** One name per line, as written ("Myriam Da Silva, CheckIT Learning"). */
export function Byline({ authors }: { authors: NewsAuthor[] }) {
  const { t } = useTranslation("giee");
  const names = authors.length ? authors.map((a) => a.name) : [t("news.team")];
  return (
    <span className="flex flex-col gap-1 text-[13px] font-semibold leading-[1.3] lg:text-[14px]">
      {names.map((name) => (
        <span key={name}>{name}</span>
      ))}
    </span>
  );
}

export function ArrowRight({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`flex-none ${className}`}>
      <path d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}

export function ArrowOut({ className = "h-[14px] w-[14px]", strokeWidth = 2.2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 22 22" fill="none" aria-hidden="true" className={`flex-none ${className}`}>
      <path d="M4 18 18 4M8 4h10v10" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" />
    </svg>
  );
}

/** Small tags above a row's title. */
export function NewsTags({ item, latest }: { item: NewsItem; latest?: boolean }) {
  const { t } = useTranslation("giee");
  const tag =
    "inline-flex h-[22px] items-center gap-[6px] whitespace-nowrap rounded-[4px_4px_10px_4px] pl-2 pr-[9px] text-[12px] font-semibold lg:h-[26px] lg:text-[13px]";
  const dot = "h-[6px] w-[6px] rounded-[2px_2px_5px_2px] lg:h-[7px] lg:w-[7px]";
  if (item.url) {
    return (
      <span className="flex">
        <span className={`${tag} bg-giee-royal/10 text-[#1E2A8A]`}>
          <ArrowOut className="h-2 w-2 lg:h-[9px] lg:w-[9px]" strokeWidth={2.8} />
          {t("news.elsewhere", { source: item.source })}
        </span>
      </span>
    );
  }
  return (
    <span className="flex flex-wrap gap-2">
      {latest && (
        <span className={`${tag} bg-giee-orange/[0.26] text-[#5A3A06]`}>
          <span aria-hidden="true" className={`${dot} bg-[#E58A13]`} />
          {t("news.latest")}
        </span>
      )}
      <span className={`${tag} bg-giee-navy/[0.07] text-giee-ink-2`}>
        <span aria-hidden="true" className={`${dot} bg-giee-navy`} />
        {t("news.gieeArticle")}
      </span>
    </span>
  );
}
