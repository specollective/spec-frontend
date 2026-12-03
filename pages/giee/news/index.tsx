import { useState } from "react";
import Link from "next/link";
import type { GetStaticProps } from "next";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next/pages";
import { serverSideTranslations } from "next-i18next/pages/serverSideTranslations";
import GieeLayout from "../../../components/GieeLayout";
import GieeHero from "../../../components/GieeHero";
import { GIEE_LINKEDIN_GROUP_URL } from "../../../components/GieeFooter";
import {
  ArrowOut,
  ArrowRight,
  Byline,
  NewsTags,
  btnHover,
  formatNewsDate,
} from "../../../components/GieeNews";
import { breadcrumbLd } from "../../../utils/seo";
import nextI18NextConfig from "../../../next-i18next.config";
import { getNewsItems, type NewsItem } from "../../../utils/gieeNews";

interface Props {
  items: NewsItem[];
}

export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => ({
  props: {
    items: getNewsItems(locale),
    ...(await serverSideTranslations(
      locale ?? nextI18NextConfig.i18n.defaultLocale,
      ["common", "giee"],
      nextI18NextConfig,
    )),
  },
});

type Filter = "all" | "giee" | "elsewhere";

export default function GieeNewsPage({ items }: Props) {
  const { t } = useTranslation("giee");
  const { locale } = useRouter();
  const [filter, setFilter] = useState<Filter>("all");

  const giee = items.filter((i) => !i.url);
  const counts = { all: items.length, giee: giee.length, elsewhere: items.length - giee.length };
  // The big "Latest" row only when the newest item is our own article.
  const featured = items[0] && !items[0].url ? items[0].slug : undefined;
  const shown = items.filter((i) => filter === "all" || (filter === "giee") === !i.url);

  return (
    <GieeLayout
      title={t("meta.news.title")}
      description={t("meta.news.description")}
      jsonLd={[
        breadcrumbLd(
          [
            { name: t("breadcrumb.home"), path: "/giee/" },
            { name: t("nav.news"), path: "/giee/news/" },
          ],
          locale,
        ),
      ]}
    >
      <GieeHero
        id="news-title"
        titleLines={t("news.titleLines", { returnObjects: true }) as string[]}
        fallbackTitle={t("meta.news.title")}
        boardHeight={420}
        panelHeight={400}
        titleTop={150}
        titleSize={96}
      />

      <section className="mx-auto max-w-[1440px] px-4 pt-8 lg:grid lg:grid-cols-12 lg:gap-x-6 lg:px-16 lg:pt-[72px]">
        <p className="m-0 text-[20px] font-medium leading-[1.3] tracking-[-0.015em] [text-wrap:pretty] lg:col-span-9 lg:text-[34px] lg:leading-[1.18] lg:tracking-[-0.02em]">
          {t("news.intro")}
        </p>
      </section>

      <section
        aria-labelledby="news-all"
        className="mx-auto max-w-[1440px] px-4 pt-12 lg:px-16 lg:pt-24"
      >
        <div className="flex items-baseline justify-between gap-4 pb-4 lg:pb-5">
          <h2 id="news-all" className="m-0 text-[16px] font-bold leading-[1.3] lg:text-[18px]">
            {t("news.allNews")}
          </h2>
          <p aria-live="polite" className="m-0 text-right text-[13px] font-medium text-giee-muted lg:text-[15px]">
            {t(`news.count.${filter}`, { count: counts[filter] })}
          </p>
        </div>

        <div className="lg:flex lg:items-center lg:justify-between lg:gap-6 lg:pb-7">
          <div
            role="group"
            aria-label={t("news.filters.label")}
            className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:gap-[10px] lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {(["all", "giee", "elsewhere"] as const).map((key) => {
              const on = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={on}
                  className={`inline-flex h-11 flex-none items-center gap-2 rounded-[10px_10px_22px_10px] px-4 text-[15px] font-semibold shadow-[inset_0_0_0_1.5px_#111322] transition-colors duration-200 lg:h-12 lg:gap-[10px] lg:rounded-[10px_10px_24px_10px] lg:px-5 lg:text-[16px] ${
                    on ? "bg-giee-navy text-giee-cream" : "bg-transparent text-giee-navy hover:bg-giee-navy/[0.06]"
                  }`}
                >
                  {t(`news.filters.${key}`)}
                  <span className="text-[13px] font-semibold opacity-[0.72] lg:text-[14px]">{counts[key]}</span>
                </button>
              );
            })}
          </div>
          <p className="mb-5 mt-[14px] flex flex-wrap gap-x-[18px] gap-y-[6px] text-[13px] font-medium text-giee-ink-3 lg:m-0 lg:gap-[22px] lg:text-[15px]">
            <span className="inline-flex items-center gap-[7px] lg:gap-2">
              <svg viewBox="0 0 40 16" fill="none" aria-hidden="true" className="h-[9px] w-[18px] lg:h-[10px] lg:w-[22px]">
                <path d="M1 8H37.5M33 3.5 37.5 8l-4.5 4.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
              </svg>
              {t("news.legendHere")}
            </span>
            <span className="inline-flex items-center gap-[7px] lg:gap-2">
              <ArrowOut className="h-[11px] w-[11px] lg:h-3 lg:w-3" strokeWidth={2.6} />
              {t("news.legendAway")}
            </span>
          </p>
        </div>

        {shown.length ? (
          <ol className="m-0 list-none border-t-2 border-giee-navy p-0">
            {shown.map((item) => (
              <NewsRow key={item.slug} item={item} featured={item.slug === featured} />
            ))}
          </ol>
        ) : (
          <p className="m-0 border-t-2 border-giee-navy py-10 text-[17px] text-giee-muted">
            {t("news.empty")}
          </p>
        )}

        <div className="mt-16 flex flex-col gap-4 lg:mt-24 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-6">
          <h2 className="m-0 text-[26px] font-bold leading-[1.05] tracking-[-0.025em] lg:col-span-4 lg:text-[34px]">
            {t("news.stayTitle")}
          </h2>
          <p className="m-0 text-[17px] leading-[1.5] text-giee-ink-3 lg:col-span-5 lg:col-start-5 lg:text-[19px]">
            {t("news.stayBody")}
          </p>
          <div className="lg:col-span-3 lg:col-start-10 lg:flex lg:justify-end">
            <a
              href={GIEE_LINKEDIN_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex h-14 items-center gap-2 rounded-[10px_10px_28px_10px] px-[26px] text-[17px] font-semibold shadow-[inset_0_0_0_1.5px_#111322] ${btnHover}`}
            >
              {t("news.stayCta")}
              <ArrowOut className="h-3 w-3" />
              <span className="sr-only">{t("footer.newTab")}</span>
            </a>
          </div>
        </div>
      </section>
    </GieeLayout>
  );
}

function NewsRow({ item, featured }: { item: NewsItem; featured: boolean }) {
  const { t, i18n } = useTranslation("giee");
  const external = Boolean(item.url);
  const date = formatNewsDate(item.date, i18n.language);
  const sub = external
    ? item.domain
    : t("news.minRead", { count: item.readingMinutes });

  const title = featured
    ? "text-[24px] font-bold leading-[1.08] tracking-[-0.02em] lg:text-[52px] lg:leading-[1.02] lg:tracking-[-0.032em]"
    : external
      ? "text-[20px] font-[650] leading-[1.1] tracking-[-0.015em] lg:text-[28px] lg:tracking-[-0.02em]"
      : "text-[20px] font-bold leading-[1.1] tracking-[-0.02em] lg:text-[34px] lg:leading-[1.05] lg:tracking-[-0.025em]";
  const tint = featured ? "lg:hover:bg-giee-cream" : external ? "lg:hover:bg-[#ECE9DF]" : "lg:hover:bg-[#DDE2FE]";
  const button =
    "flex h-12 items-center justify-between gap-[10px] whitespace-nowrap rounded-[10px_10px_24px_10px] px-[18px] text-[15px] font-[650] transition-colors duration-200 group-hover:bg-giee-navy group-hover:text-white lg:inline-flex lg:h-[52px] lg:rounded-[10px_10px_26px_10px] lg:px-[22px] lg:text-[16px]";

  const linkProps = external
    ? { href: item.url!, target: "_blank", rel: "noopener noreferrer" }
    : { href: `/giee/news/${item.slug}` };
  const Anchor = external ? "a" : Link;
  // Outside pieces with no named author get no byline (not "GIEE team").
  const byline = external && !item.authors.length ? null : <Byline authors={item.authors} />;
  // Copy without a translation stays English: say so to screen readers.
  const lang = item.lang !== i18n.language ? item.lang : undefined;

  return (
    <li className="border-b border-giee-rule">
      <Anchor
        {...linkProps}
        className={`group flex flex-col gap-[10px] pb-6 pt-[22px] transition-colors duration-200 lg:grid lg:grid-cols-[220px_minmax(0,1fr)_minmax(220px,max-content)] lg:items-start lg:gap-x-8 lg:px-[22px] ${tint} ${
          featured ? "lg:pb-12 lg:pt-11" : external ? "lg:py-[30px]" : "lg:py-8"
        }`}
      >
        <span className={`hidden flex-col gap-[6px] lg:flex ${featured ? "pt-11" : "pt-1"}`}>
          <span className="text-[16px] font-semibold">{date}</span>
          <span className="text-[14px] font-medium text-giee-muted [overflow-wrap:anywhere]">{sub}</span>
          {byline && <span className="mt-[10px]">{byline}</span>}
        </span>

        <span className={`flex flex-col gap-[10px] ${featured ? "lg:gap-4" : "lg:gap-3"}`}>
          <NewsTags item={item} latest={featured} />
          <span className="text-[13px] font-medium leading-[1.4] text-giee-muted [overflow-wrap:anywhere] lg:hidden">
            {date} · {sub}
          </span>
          {byline && <span className="lg:hidden">{byline}</span>}
          <span lang={lang} className={`max-w-[900px] [text-wrap:pretty] ${title}`}>{item.title}</span>
          <span
            lang={lang}
            className={`line-clamp-3 max-w-[760px] text-[15px] leading-[1.5] text-giee-muted lg:line-clamp-none ${
              featured ? "lg:text-[19px]" : "lg:text-[17px]"
            }`}
          >
            {item.excerpt}
          </span>
        </span>

        <span className={`mt-[6px] flex flex-col gap-2 lg:mt-0 lg:items-end ${featured ? "lg:pt-11" : ""}`}>
          {external ? (
            <>
              <span className={`${button} shadow-[inset_0_0_0_1.5px_#111322]`}>
                {t("news.openOn", { source: item.source })}
                <ArrowOut />
              </span>
              <span className="hidden text-[13px] font-medium text-giee-muted lg:block">
                {t("news.newTab")}
              </span>
              <span className="sr-only">{t("news.newTabSr", { domain: item.domain })}</span>
            </>
          ) : (
            <span className={`${button} bg-giee-navy text-giee-cream`}>
              {t("news.readArticle")}
              <ArrowRight />
            </span>
          )}
        </span>
      </Anchor>
    </li>
  );
}
