import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { marked, type Tokens } from "marked";

// GIEE news lives in content/giee/news/<slug>.md; a translation goes in
// content/giee/news/<locale>/<slug>.md. Frontmatter (strings quoted):
//
//   title: "…"
//   date: "2026-09-27"          # or "2026-04" when only the month is known
//   excerpt: "…"
//   authors:                    # optional; none = "GIEE team"
//     - name: "Joe Torreggiani"
//       role: "Branding & Marketing, GIEE"
//   partners: ["SPEC", "GOER"]  # optional; logos from GieePartnerLogos
//   url: "https://…"            # elsewhere items only: listed, links out,
//   source: "GOER"              # no page here; source defaults to the host
//
// Items on the same date keep file-name order (hence 1-…, 2-… prefixes).

export interface NewsAuthor {
  name: string;
  role?: string;
}

export interface NewsItem {
  slug: string;
  title: string;
  /** YYYY-MM-DD, or YYYY-MM when only the month is known. */
  date: string;
  excerpt: string;
  authors: NewsAuthor[];
  /** The language the copy is written in (falls back to English). */
  lang: string;
  /** Elsewhere items only. */
  url?: string;
  /** The url's host, without www. */
  domain?: string;
  source?: string;
  readingMinutes?: number;
}

export type NewsBlock =
  | { type: "lead" | "p" | "html"; html: string }
  | { type: "h2"; id: string; html: string; n: number }
  | { type: "quote"; paras: string[]; name?: string; role?: string };

export interface NewsArticle extends NewsItem {
  partners: string[];
  blocks: NewsBlock[];
}

const CONTENT_DIR = path.join(process.cwd(), "content", "giee", "news");
const WORDS_PER_MINUTE = 230;

function readFile(slug: string, locale?: string) {
  const localized = locale ? path.join(CONTENT_DIR, locale, `${slug}.md`) : "";
  const fallback = path.join(CONTENT_DIR, `${slug}.md`);
  const useLocalized = locale && locale !== "en" && fs.existsSync(localized);
  const filePath = useLocalized ? localized : fallback;
  if (!fs.existsSync(filePath)) return null;

  const { data, content } = matter(fs.readFileSync(filePath, "utf8"));
  // gray-matter turns unquoted dates into Date objects: insist on strings.
  for (const key of ["title", "date", "excerpt"]) {
    if (typeof data[key] !== "string") {
      throw new Error(`News item ${slug}: frontmatter "${key}" must be a quoted string`);
    }
  }
  const authors: NewsAuthor[] = Array.isArray(data.authors)
    ? data.authors.map((a: NewsAuthor | string) =>
        typeof a === "string" ? { name: a } : { name: a.name, ...(a.role ? { role: a.role } : {}) },
      )
    : [];

  const item: NewsItem = {
    slug,
    title: data.title,
    date: data.date,
    excerpt: data.excerpt,
    authors,
    lang: useLocalized ? locale : "en",
  };
  if (typeof data.url === "string") {
    item.url = data.url;
    item.domain = new URL(data.url).hostname.replace(/^www\./, "");
    item.source = typeof data.source === "string" ? data.source : item.domain;
  } else {
    const words = content.split(/\s+/).filter(Boolean).length;
    item.readingMinutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  }
  const partners: string[] = Array.isArray(data.partners) ? data.partners : [];
  return { item, content, partners };
}

function slugs() {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}

/** Everything in the newsroom, newest first. */
export function getNewsItems(locale?: string): NewsItem[] {
  return slugs()
    .map((slug) => readFile(slug, locale)?.item)
    .filter((item): item is NewsItem => Boolean(item))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Slugs of the items that have a page here (not the elsewhere links). */
export function getArticleSlugs(): string[] {
  return getNewsItems().filter((i) => !i.url).map((i) => i.slug);
}

export function getNewsArticle(slug: string, locale?: string): NewsArticle | null {
  const file = readFile(slug, locale);
  if (!file || file.item.url) return null;
  return { ...file.item, partners: file.partners, blocks: toBlocks(file.content) };
}

function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Markdown → the blocks the article page lays out: the first paragraph is the
 * lead, ## headings are numbered and anchored (for "On this page"), and a
 * blockquote whose last line starts with "—" becomes a quote card with that
 * line as its attribution ("— Name, Role").
 */
export function toBlocks(markdown: string): NewsBlock[] {
  const blocks: NewsBlock[] = [];
  const ids = new Set<string>();
  let n = 0;
  for (const token of marked.lexer(markdown)) {
    if (token.type === "space") continue;
    if (token.type === "paragraph") {
      const html = marked.parseInline(token.text) as string;
      blocks.push({ type: blocks.length ? "p" : "lead", html });
    } else if (token.type === "heading" && token.depth === 2) {
      const html = marked.parseInline(token.text) as string;
      let id = slugify(html) || `section-${n + 1}`;
      while (ids.has(id)) id += "-";
      ids.add(id);
      blocks.push({ type: "h2", id, html, n: ++n });
    } else if (token.type === "blockquote") {
      const paras = (token as Tokens.Blockquote).tokens
        .filter((t): t is Tokens.Paragraph => t.type === "paragraph")
        .map((t) => t.text);
      const by = paras.length > 1 ? paras[paras.length - 1].match(/^\s*[—–-]{1,2}\s*([\s\S]+)$/) : null;
      if (by) paras.pop();
      const [name, ...role] = by ? by[1].split(", ") : [];
      const last = paras.length - 1;
      blocks.push({
        type: "quote",
        paras: paras.map((p, i) => {
          let text = p;
          if (i === 0) text = text.replace(/^\s*["“]/, "");
          if (i === last) text = text.replace(/["”]\s*$/, "");
          return marked.parseInline(text) as string;
        }),
        ...(name ? { name: marked.parseInline(name) as string } : {}),
        ...(role.length ? { role: marked.parseInline(role.join(", ")) as string } : {}),
      });
    } else {
      blocks.push({ type: "html", html: marked.parser([token]) });
    }
  }
  return blocks;
}
