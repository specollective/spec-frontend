import type { GetServerSideProps } from "next";
import { buildSitemap, type Route } from "../utils/sitemap";
import { DEFAULT_LOCALE } from "../utils/seo";
import { SITEMAP_ROUTES } from "../constants/seo";
import { getArticleSlugs } from "../utils/gieeNews";

export const getServerSideProps: GetServerSideProps = async ({ res, locale }) => {
  // One sitemap for the whole site: /fr/sitemap.xml is not a thing.
  if (locale && locale !== DEFAULT_LOCALE) return { notFound: true };
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
  // News articles come from content/giee/news, so they are listed here.
  const articles: Route[] = getArticleSlugs().map((slug) => ({
    path: `/giee/news/${slug}/`,
    section: "giee",
    changefreq: "yearly",
    priority: 0.5,
  }));
  res.write(buildSitemap([...(SITEMAP_ROUTES as Route[]), ...articles]));
  res.end();
  return { props: {} };
};

export default function Sitemap() {
  return null;
}
