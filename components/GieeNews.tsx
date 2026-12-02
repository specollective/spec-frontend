// Shared pieces for the GIEE newsroom (/giee/news and its articles).
import { useTranslation } from "next-i18next/pages";
import { GieeMark } from "./GieeGlass";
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

// Avatar tints, as on the boards (ground / initials).
const TINTS: [string, string][] = [
  ["#F9DCEA", "#8A1F55"],
  ["#DDE2FE", "#1E2A8A"],
  ["#FCE9C6", "#6B4508"],
  ["#DCEEDA", "#1F5A1A"],
];

const initials = (name: string) =>
  name
    .replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, "")
    .split(/\s+/)
    .filter((w) => w[0].toLowerCase() !== w[0].toUpperCase())
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

function tint(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

const AVATAR = {
  sm: "h-6 w-6 rounded-[5px_5px_12px_5px] text-[9px] lg:h-[26px] lg:w-[26px] lg:rounded-[6px_6px_14px_6px] lg:text-[10px]",
  lg: "h-9 w-9 rounded-[8px_8px_19px_8px] text-[14px] lg:h-10 lg:w-10 lg:rounded-[9px_9px_22px_9px] lg:text-[15px]",
};

/** A square-ish initials tile; no authors means the GIEE team (the mark). */
export function Avatar({
  author,
  size = "sm",
  ring = "#FAF8F1",
  className = "",
}: {
  author?: NewsAuthor;
  size?: "sm" | "lg";
  ring?: string;
  className?: string;
}) {
  const [bg, fg] = author ? tint(author.name) : ["#111322", "#F1ECDB"];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex flex-none items-center justify-center font-bold tracking-[0.02em] ${AVATAR[size]} ${className}`}
      style={{ background: bg, color: fg, boxShadow: `0 0 0 2px ${ring}` }}
    >
      {author ? initials(author.name) : <GieeMark tone="cream" className="h-[11px] w-4" />}
    </span>
  );
}

/** Overlapping avatars and the names: "Joe Torreggiani & Dennise Rodríguez Ávila". */
export function Byline({ authors, ring }: { authors: NewsAuthor[]; ring?: string }) {
  const { t } = useTranslation("giee");
  return (
    <span className="flex items-center gap-2">
      <span className="flex flex-none pl-[2px]">
        {authors.length ? (
          authors.map((a, i) => (
            <Avatar key={a.name} author={a} ring={ring} className={i ? "-ml-[6px]" : ""} />
          ))
        ) : (
          <Avatar ring={ring} />
        )}
      </span>
      <span className="text-[13px] font-semibold leading-[1.3] lg:text-[14px]">
        {authors.length ? authors.map((a) => a.name).join(" & ") : t("news.team")}
      </span>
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
