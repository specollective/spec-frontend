import { useState } from "react";
import Link from "next/link";
import type { GetStaticPaths, GetStaticProps } from "next";
import { useTranslation } from "next-i18next/pages";
import { serverSideTranslations } from "next-i18next/pages/serverSideTranslations";
import GieeLayout from "../../../components/GieeLayout";
import { GIEE_LINKEDIN_GROUP_URL } from "../../../components/GieeFooter";
import { PartnerLogo } from "../../../components/GieePartnerLogos";
import {
  ArrowOut,
  ArrowRight,
  Avatar,
  Byline,
  btnHover,
  formatNewsDate,
  linkUnderline,
} from "../../../components/GieeNews";
import nextI18NextConfig from "../../../next-i18next.config";
import { ORGANIZATION_ID, absoluteUrl, breadcrumbLd } from "../../../utils/seo";
import {
  getArticleSlugs,
  getNewsArticle,
  getNewsItems,
  type NewsArticle,
  type NewsBlock,
  type NewsItem,
} from "../../../utils/gieeNews";

interface Props {
  article: NewsArticle;
  /** The newest other GIEE article, for "More from the newsroom". */
  next: NewsItem | null;
  total: number;
}

export const getStaticPaths: GetStaticPaths = async ({ locales }) => ({
  paths: (locales ?? ["en"]).flatMap((locale) =>
    getArticleSlugs().map((slug) => ({ params: { slug }, locale })),
  ),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props, { slug: string }> = async ({
  params,
  locale,
}) => {
  const article = getNewsArticle(params!.slug, locale);
  if (!article) return { notFound: true };
  const items = getNewsItems(locale);
  return {
    props: {
      article,
      next: items.find((i) => !i.url && i.slug !== article.slug) ?? null,
      total: items.length,
      ...(await serverSideTranslations(
        locale ?? nextI18NextConfig.i18n.defaultLocale,
        ["common", "giee"],
        nextI18NextConfig,
      )),
    },
  };
};

export default function GieeNewsArticlePage({ article, next, total }: Props) {
  const { t, i18n } = useTranslation("giee");
  const locale = i18n.language;
  const path = `/giee/news/${article.slug}/`;
  const url = absoluteUrl(path, locale);
  const date = formatNewsDate(article.date, locale);
  const minutes = article.readingMinutes ?? 1;
  const lang = article.lang !== locale ? article.lang : undefined;
  const sections = article.blocks.filter(
    (b): b is Extract<NewsBlock, { type: "h2" }> => b.type === "h2",
  );

  return (
    <GieeLayout
      title={article.title}
      description={article.excerpt}
      jsonLd={[
        breadcrumbLd(
          [
            { name: t("breadcrumb.home"), path: "/giee/" },
            { name: t("nav.news"), path: "/giee/news/" },
            { name: article.title, path },
          ],
          locale,
        ),
        {
          "@type": "NewsArticle",
          "@id": `${url}#article`,
          headline: article.title,
          description: article.excerpt,
          datePublished: article.date,
          inLanguage: article.lang,
          mainEntityOfPage: url,
          author: article.authors.length
            ? article.authors.map((a) => ({ "@type": "Person", name: a.name }))
            : { "@id": ORGANIZATION_ID },
          publisher: { "@id": ORGANIZATION_ID },
        },
      ]}
    >
      <ArticleHero title={article.title} lang={lang} />

      <section
        aria-label={t("news.article.label")}
        className="mx-auto max-w-[1440px] px-4 pt-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-6 lg:px-16 lg:pt-[88px]"
      >
        {/* Phone: the meta sits above the article. */}
        <div className="lg:hidden">
          <p className="m-0 text-[14px] font-medium leading-[1.4] text-giee-muted">
            {date} · {t("news.minRead", { count: minutes })}
          </p>
          <div className="mt-4">
            <p className="mb-[10px] mt-0 text-[13px] font-medium text-giee-muted">
              {t("news.article.writtenBy")}
            </p>
            <Authors article={article} />
          </div>
          <Partners names={article.partners} className="mt-4" />
        </div>

        <aside className="hidden lg:col-span-3 lg:block">
          <dl className="m-0 flex flex-col border-t-[1.5px] border-giee-navy">
            <div className="border-b border-giee-rule py-[14px]">
              <dt className="text-[14px] font-medium text-giee-muted">{t("news.article.published")}</dt>
              <dd className="m-0 mt-1 text-[17px] font-semibold">{date}</dd>
            </div>
            <div className="border-b border-giee-rule pb-4 pt-[14px]">
              <dt className="text-[14px] font-medium text-giee-muted">{t("news.article.writtenBy")}</dt>
              <dd className="m-0 mt-3">
                <Authors article={article} />
              </dd>
            </div>
            <div className="border-b border-giee-rule py-[14px]">
              <dt className="text-[14px] font-medium text-giee-muted">{t("news.article.readingTime")}</dt>
              <dd className="m-0 mt-1 text-[17px] font-semibold">
                {t("news.article.minutes", { count: minutes })}
              </dd>
            </div>
          </dl>

          {sections.length > 1 && (
            <nav aria-labelledby="on-this-page" className="mt-10">
              <p id="on-this-page" className="m-0 text-[14px] font-medium text-giee-muted">
                {t("news.article.onThisPage")}
              </p>
              <ol lang={lang} className="m-0 mt-3 flex list-none flex-col gap-[10px] p-0">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className={`text-[16px] font-medium leading-[1.35] ${linkUnderline}`}
                      dangerouslySetInnerHTML={{ __html: s.html }}
                    />
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {article.partners.length > 0 && (
            <div className="mt-10">
              <p className="m-0 text-[14px] font-medium text-giee-muted">{t("news.article.inThisArticle")}</p>
              <Partners names={article.partners} className="mt-3" />
            </div>
          )}

          <Share url={url} className="mt-10" />
        </aside>

        <article lang={lang} className="max-w-[720px] lg:col-span-8 lg:col-start-4">
          <ArticleBody blocks={article.blocks} />

          <Share url={url} className="mt-12 border-t-[1.5px] border-giee-navy pt-5 lg:hidden" />
          <div
            lang={lang ? locale : undefined}
            className="mt-7 flex items-center justify-between gap-4 text-[15px] lg:mt-[72px] lg:border-t-[1.5px] lg:border-giee-navy lg:pt-6 lg:text-[17px]"
          >
            <Link href="/giee/news" className={`inline-flex items-center gap-2 font-semibold lg:gap-[10px] ${linkUnderline}`}>
              <ArrowRight className="h-4 w-4 rotate-180" />
              {t("news.article.backToAll")}
            </Link>
            <a href="#top" className={`font-medium ${linkUnderline}`}>
              {t("news.article.backToTop")} <span aria-hidden="true">↑</span>
            </a>
          </div>
        </article>
      </section>

      <section
        aria-labelledby="news-more"
        className="mx-auto max-w-[1440px] px-4 pt-[88px] lg:px-16 lg:pt-[152px]"
      >
        <div aria-hidden="true" className="border-t-2 border-giee-navy" />
        <div className="mt-6 flex flex-col items-start gap-5 lg:mt-12 lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-6">
          <h2
            id="news-more"
            className="m-0 text-[36px] font-bold leading-[0.98] tracking-[-0.035em] lg:col-span-8 lg:text-[64px] lg:leading-[0.96]"
          >
            {t("news.article.more")}
          </h2>
          <Link
            href="/giee/news"
            className={`inline-flex h-14 items-center rounded-[10px_10px_28px_10px] px-[26px] text-[17px] font-semibold shadow-[inset_0_0_0_1.5px_#111322] lg:col-span-3 lg:col-start-10 lg:mb-1 lg:justify-self-end ${btnHover}`}
          >
            {t("news.article.allCount", { count: total })}
          </Link>
        </div>

        <div className="mt-6 flex flex-col gap-3 lg:mt-14 lg:grid lg:grid-cols-2 lg:gap-6">
          {next && (
            <Link
              href={`/giee/news/${next.slug}`}
              className="flex flex-col justify-between gap-8 rounded-[24px_24px_90px_24px/24px_24px_70px_24px] bg-giee-cream px-[22px] pb-[26px] pt-6 transition-transform duration-300 ease-giee hover:-translate-y-[2px] motion-reduce:hover:translate-y-0 lg:min-h-[340px] lg:rounded-[36px_96px_36px_36px] lg:px-11 lg:pb-11 lg:pt-10"
            >
              <span className="flex flex-col gap-[14px]">
                <span className="text-[13px] font-medium text-giee-muted lg:text-[15px]">
                  {formatNewsDate(next.date, locale)} · {t("news.minRead", { count: next.readingMinutes })}
                </span>
                <Byline authors={next.authors} ring="#F1ECDB" />
                <span
                  lang={next.lang !== locale ? next.lang : undefined}
                  className="max-w-[520px] text-[22px] font-bold leading-[1.08] tracking-[-0.02em] [text-wrap:pretty] lg:text-[32px] lg:leading-[1.05] lg:tracking-[-0.025em]"
                >
                  {next.title}
                </span>
                <span
                  lang={next.lang !== locale ? next.lang : undefined}
                  className="line-clamp-3 max-w-[520px] text-[15px] leading-[1.5] text-giee-ink-3 lg:text-[17px]"
                >
                  {next.excerpt}
                </span>
              </span>
              <span className="inline-flex items-center gap-3 text-[16px] font-[650] lg:text-[17px]">
                {t("news.article.read")} <ArrowRight />
              </span>
            </Link>
          )}

          <div className="giee-on-navy flex flex-col justify-between gap-8 rounded-[24px_90px_24px_24px/24px_70px_24px_24px] bg-giee-navy px-[22px] pb-[26px] pt-6 text-white lg:min-h-[340px] lg:rounded-[36px_36px_96px_36px] lg:px-11 lg:pb-11 lg:pt-10">
            <span className="flex flex-col gap-[14px]">
              <h3 className="m-0 text-[26px] font-bold leading-[1.05] tracking-[-0.025em] text-giee-cream lg:text-[32px]">
                {t("news.stayTitle")}
              </h3>
              <p className="m-0 max-w-[440px] text-[15px] leading-[1.5] text-[#C9CBD8] lg:text-[17px]">
                {t("news.stayBody")}
              </p>
            </span>
            <a
              href={GIEE_LINKEDIN_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex h-14 items-center gap-2 self-start rounded-[10px_10px_28px_10px] bg-giee-cream px-[26px] text-[17px] font-semibold text-giee-navy ${btnHover}`}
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

/**
 * The navy title panel. Unlike GieeHero its height follows the title, so on
 * desktop it is laid out in flow (in 1440-board units, via cqw) and GieeNavbar
 * measures it instead of reading a fixed data-h.
 */
function ArticleHero({ title, lang }: { title: string; lang?: string }) {
  const { t } = useTranslation("giee");
  return (
    <section
      id="top"
      aria-labelledby="article-title"
      className="relative mx-auto max-w-[1440px]"
      style={{ containerType: "inline-size" }}
    >
      <div
        data-giee-panel="phone"
        className="relative mx-[10px] mt-[10px] flex flex-col items-start rounded-[24px_24px_130px_24px] bg-giee-navy px-4 pb-14 pt-[92px] text-giee-cream lg:mx-[1.3889cqw] lg:mt-[1.3889cqw] lg:w-[76.3889cqw] lg:rounded-none lg:bg-transparent lg:pb-[5.2778cqw] lg:pl-[2.0139cqw] lg:pr-0 lg:pt-[8.75cqw]"
      >
        <div
          aria-hidden="true"
          data-giee-panel="desktop"
          className="absolute inset-0 hidden rounded-[2.5cqw_2.5cqw_20.8333cqw_2.5cqw] bg-giee-navy lg:block"
        />
        <Link
          href="/giee/news"
          className={`relative mb-[18px] inline-flex items-center gap-2 text-[15px] font-semibold leading-[1.3] lg:mb-[2.1389cqw] lg:gap-[0.6944cqw] lg:text-[max(14px,1.1111cqw)] lg:leading-[1.2] ${linkUnderline}`}
        >
          <ArrowRight className="h-4 w-4 rotate-180" />
          {t("news.allNews")}
        </Link>
        <h1
          id="article-title"
          lang={lang}
          className="relative m-0 text-[28px] font-bold leading-[1.05] tracking-[-0.03em] [text-wrap:pretty] lg:w-[66.6667cqw] lg:text-[3.8889cqw] lg:leading-none"
        >
          {title}
        </h1>
      </div>
    </section>
  );
}

function Authors({ article }: { article: NewsArticle }) {
  const { t } = useTranslation("giee");
  const authors = article.authors.length ? article.authors : [undefined];
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {authors.map((a, i) => (
        <li key={a?.name ?? i} className="flex items-center gap-3">
          <Avatar author={a} size="lg" />
          <span className="flex flex-col gap-[2px]">
            <span className="text-[15px] font-semibold lg:text-[16px]">{a?.name ?? t("news.team")}</span>
            {a?.role && <span className="text-[13px] font-medium text-giee-muted">{a.role}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Partners({ names, className = "" }: { names: string[]; className?: string }) {
  const { t } = useTranslation("giee");
  if (!names.length) return null;
  return (
    <ul
      aria-label={t("news.article.partners")}
      className={`isolate m-0 grid list-none grid-cols-2 border-y border-giee-rule p-0 ${className}`}
    >
      {names.map((name) => (
        <li
          key={name}
          className="flex h-14 items-center justify-center border-giee-rule lg:h-[72px] [&:not(:last-child)]:border-r"
        >
          <PartnerLogo name={name} box={[100, 28]} phoneBox={[80, 22]} />
        </li>
      ))}
    </ul>
  );
}

function Share({ url, className = "" }: { url: string; className?: string }) {
  const { t } = useTranslation("giee");
  const [copied, setCopied] = useState(false);
  const button = `inline-flex h-11 items-center gap-2 rounded-[8px_8px_22px_8px] px-[18px] text-[15px] font-semibold shadow-[inset_0_0_0_1.5px_#111322] ${btnHover}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // No clipboard (insecure context, denied): the address bar still works.
    }
  };
  return (
    <div className={`flex flex-col gap-[10px] lg:gap-3 ${className}`}>
      <p className="m-0 text-[13px] font-medium text-giee-muted lg:text-[14px]">{t("news.article.share")}</p>
      <div className="flex gap-2">
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={button}
        >
          LinkedIn
          <ArrowOut className="h-[10px] w-[10px]" />
          <span className="sr-only">{t("footer.newTab")}</span>
        </a>
        <button type="button" onClick={copy} className={`${button} bg-transparent`}>
          <span aria-live="polite">{copied ? t("news.article.copied") : t("news.article.copy")}</span>
        </button>
      </div>
    </div>
  );
}

// Quote cards alternate pink and blue, the big corner swapping sides.
const QUOTE_STYLES = [
  "bg-[#F9DCEA] rounded-[24px_24px_24px_72px] lg:rounded-[36px_36px_36px_96px]",
  "bg-[#DDE2FE] rounded-[24px_72px_24px_24px] lg:rounded-[36px_96px_36px_36px]",
];
const QUOTE_MARKS = ["bg-[#DA4792]", "bg-giee-royal"];

const inline =
  "[&_a]:underline [&_a]:decoration-[1.5px] [&_a]:underline-offset-4 [&_code]:rounded-[4px_4px_8px_4px] [&_code]:bg-giee-cream [&_code]:px-[6px] [&_code]:py-px [&_code]:text-[0.9em] [&_strong]:font-semibold";
const body = `mb-0 mt-5 text-[17px] leading-[1.6] text-[#2A2C3B] lg:mt-7 lg:text-[20px] ${inline}`;

function ArticleBody({ blocks }: { blocks: NewsBlock[] }) {
  let quotes = 0;
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "lead":
            return (
              <p
                key={i}
                className={`mb-0 mt-8 text-[22px] font-medium leading-[1.3] tracking-[-0.015em] [text-wrap:pretty] lg:mt-0 lg:text-[30px] lg:leading-[1.25] lg:tracking-[-0.02em] ${inline}`}
                dangerouslySetInnerHTML={{ __html: b.html }}
              />
            );
          case "p":
            return <p key={i} className={body} dangerouslySetInnerHTML={{ __html: b.html }} />;
          case "h2":
            return (
              <h2
                key={i}
                id={b.id}
                className="mb-0 mt-14 flex scroll-mt-32 flex-col gap-[10px] border-t-[1.5px] border-giee-navy pt-4 text-[26px] font-bold leading-[1.1] tracking-[-0.025em] lg:mt-20 lg:grid lg:grid-cols-[56px_minmax(0,1fr)] lg:gap-0 lg:pt-5 lg:text-[40px] lg:leading-[1.05] lg:tracking-[-0.03em]"
              >
                <span
                  aria-hidden="true"
                  className="text-[13px] font-semibold leading-[1.3] tracking-normal text-giee-muted lg:pt-[6px] lg:text-[16px]"
                >
                  {String(b.n).padStart(2, "0")}
                </span>
                <span dangerouslySetInnerHTML={{ __html: b.html }} />
              </h2>
            );
          case "quote": {
            const q = quotes++ % 2;
            return (
              <figure
                key={i}
                className={`mx-0 mb-0 mt-8 flex flex-col gap-5 px-[22px] pb-7 pt-[26px] lg:mt-12 lg:gap-7 lg:px-12 lg:pb-12 lg:pt-11 ${QUOTE_STYLES[q]}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-[18px] w-[18px] rounded-[4px_4px_16px_4px] lg:h-[22px] lg:w-[22px] ${QUOTE_MARKS[q]}`}
                />
                <blockquote className={`m-0 text-[21px] font-semibold leading-[1.3] tracking-[-0.01em] [text-wrap:pretty] lg:text-[28px] lg:leading-[1.25] lg:tracking-[-0.015em] ${inline}`}>
                  {b.paras.map((html, j) => (
                    <p
                      key={j}
                      className="m-0 [&+p]:mt-4"
                      dangerouslySetInnerHTML={{
                        __html: `${j === 0 ? "“" : ""}${html}${j === b.paras.length - 1 ? "”" : ""}`,
                      }}
                    />
                  ))}
                </blockquote>
                {b.name && (
                  <figcaption className="flex flex-col gap-1">
                    <span className="text-[16px] font-bold lg:text-[18px]" dangerouslySetInnerHTML={{ __html: b.name }} />
                    {b.role && (
                      <span className="text-[14px] text-giee-ink-3 lg:text-[16px]" dangerouslySetInnerHTML={{ __html: b.role }} />
                    )}
                  </figcaption>
                )}
              </figure>
            );
          }
          default:
            return (
              <div
                key={i}
                className={`${body} [&_h3]:mt-10 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:leading-[1.15] [&_li+li]:mt-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6`}
                dangerouslySetInnerHTML={{ __html: b.html }}
              />
            );
        }
      })}
    </>
  );
}
