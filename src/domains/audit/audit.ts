import { load } from "cheerio";
import { config } from "../../core/config.js";
import { isAllowed } from "./robots.js";
import { validateStructuredData, type LdIssue } from "./structured.js";

export type Severity = "error" | "warning" | "notice";
export interface Issue {
  severity: Severity;
  code: string;
  message: string;
}

export interface PageAudit {
  url: string;
  finalUrl: string;
  status: number;
  redirected: boolean;
  timeMs: number;
  contentType: string;
  xRobotsTag: string | null;
  lang: string | null;
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  indexable: boolean;
  hreflang: { lang: string; href: string }[];
  h1: string[];
  headings: { level: number; text: string }[];
  openGraph: Record<string, string>;
  twitter: Record<string, string>;
  jsonLd: { types: string[]; errors: string[]; validation: LdIssue[] };
  images: { total: number; missingAlt: number; missingSize: number };
  links: { internal: number; external: number; nofollow: number };
  wordCount: number;
  issues: Issue[];
}

/**
 * Título ou h1 de página "não encontrada" (pt, en, es), sempre no começo: "Post não encontrado",
 * "Page not found", "404". Não pega "Arquivo não encontrado ao rodar npm" nem "Erro: module not found".
 */
const SOFT_404 =
  /^(?:404\b|err(?:or|o) 404|(?:(?:page|post|article|p[áa]gina|artigo|art[íi]culo)\s+)?(?:not found|n[ãa]o encontrad[oa]|no encontrad[oa])|(?:page|post) (?:does not|doesn['’]t) exist|p[áa]gina (?:n[ãa]o existe|inexistente))/i;

const UA = () => ({ "User-Agent": config.userAgent, Accept: "text/html,application/xhtml+xml" });

export async function fetchText(url: string, accept = "text/html") {
  const t0 = Date.now();
  const res = await fetch(url, { headers: { ...UA(), Accept: accept }, redirect: "follow", signal: AbortSignal.timeout(30_000) });
  const body = await res.text();
  return { res, body, timeMs: Date.now() - t0 };
}

const abs = (href: string | undefined, base: string) => {
  if (!href) return null;
  try {
    return new URL(href, base).toString();
  } catch {
    return null;
  }
};

/** Audits one URL like a senior SEO would on a first pass. */
export const auditPage = async (url: string): Promise<PageAudit> => (await inspectPage(url)).audit;

/** Página analisada: auditoria + links e texto (usados no crawl e na análise de conteúdo). */
export interface InspectedPage {
  audit: PageAudit;
  internalLinks: string[];
  externalLinks: string[];
  text: string;
  /** Blocos JSON-LD já parseados, como estão na página. */
  jsonLdBlocks: unknown[];
}

export async function inspectPage(url: string): Promise<InspectedPage> {
  const { res, body, timeMs } = await fetchText(url);
  const finalUrl = res.url || url;
  const $ = load(body);
  const issues: Issue[] = [];
  const add = (severity: Severity, code: string, message: string) => issues.push({ severity, code, message });

  const meta = (sel: string) => $(sel).attr("content")?.trim() || null;
  // Frameworks com streaming (ex.: Next.js) podem mandar o <title> depois, no <body>
  const title =
    ($("head > title").first().text() || $("title").filter((_, el) => !$(el).parents("svg").length).first().text()).trim() || null;
  const description = meta('meta[name="description"]');
  const canonical = abs($('link[rel="canonical"]').attr("href"), finalUrl);
  const robots = meta('meta[name="robots"]') ?? meta('meta[name="googlebot"]');
  const xRobotsTag = res.headers.get("x-robots-tag");
  const noindex = /noindex/i.test(`${robots ?? ""} ${xRobotsTag ?? ""}`);
  const hreflang = $('link[rel="alternate"][hreflang]')
    .map((_, el) => ({ lang: $(el).attr("hreflang") ?? "", href: abs($(el).attr("href"), finalUrl) ?? "" }))
    .get();
  const headings = $("h1,h2,h3,h4,h5,h6")
    .map((_, el) => ({ level: Number(el.tagName.slice(1)), text: $(el).text().replace(/\s+/g, " ").trim() }))
    .get();
  const h1 = headings.filter((h) => h.level === 1).map((h) => h.text);
  const og: Record<string, string> = {};
  $('meta[property^="og:"]').each((_, el) => void (og[$(el).attr("property")!.slice(3)] = $(el).attr("content") ?? ""));
  const tw: Record<string, string> = {};
  $('meta[name^="twitter:"]').each((_, el) => void (tw[$(el).attr("name")!.slice(8)] = $(el).attr("content") ?? ""));

  // JSON-LD: tipos e erros de sintaxe
  const ldBlocks: unknown[] = [];
  const ldErrors: string[] = [];
  $('script[type="application/ld+json"]').each((i, el) => {
    try {
      ldBlocks.push(JSON.parse($(el).text()));
    } catch (e) {
      ldErrors.push(`block ${i + 1}: ${(e as Error).message}`);
    }
  });
  const { types, issues: ldIssues } = validateStructuredData(ldBlocks);

  const host = new URL(finalUrl).host;
  let internal = 0,
    external = 0,
    nofollow = 0;
  const internalLinks = new Set<string>();
  const externalLinks = new Set<string>();
  $("a[href]").each((_, el) => {
    const h = abs($(el).attr("href"), finalUrl);
    if (!h || !/^https?:/.test(h)) return;
    const u = new URL(h);
    u.hash = "";
    if (u.host === host) {
      internal++;
      internalLinks.add(u.toString());
    } else {
      external++;
      externalLinks.add(u.toString());
    }
    if (/nofollow/i.test($(el).attr("rel") ?? "")) nofollow++;
  });
  const imgs = $("img");
  const missingAlt = imgs.filter((_, el) => $(el).attr("alt") === undefined).length;
  const missingSize = imgs.filter((_, el) => !$(el).attr("width") || !$(el).attr("height")).length;
  $("script,style,noscript,svg").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  const wordCount = text.split(" ").filter(Boolean).length;
  const lang = $("html").attr("lang") ?? null;

  // ---------- Regras ----------
  if (res.status >= 400) add("error", "http-error", `HTTP ${res.status}.`);
  // Soft 404: responde 200, mas a página diz que não existe. Pouco texto evita falso positivo em
  // artigos sobre o erro ("Como corrigir 404 no Nginx")
  const notFoundText = wordCount < 400 ? [title ?? "", h1[0] ?? ""].map((t) => t.trim()).find((t) => SOFT_404.test(t)) : undefined;
  if (res.status < 400 && notFoundText)
    add("error", "soft-404", `Returns HTTP ${res.status} but looks like a "not found" page ("${notFoundText.slice(0, 60)}"). Return 404 (or 410) so it is not indexed.`);
  if (res.redirected) add("notice", "redirected", `Redirects to ${finalUrl}. Link to the final URL directly.`);
  if (timeMs > 1500) add("warning", "slow-response", `HTML took ${timeMs} ms (aim for < 800 ms TTFB+download).`);
  if (!title) add("error", "title-missing", "Missing <title>.");
  else if (title.length > 60) add("warning", "title-long", `Title has ${title.length} chars; Google usually shows ~50-60.`);
  else if (title.length < 25) add("warning", "title-short", `Title has ${title.length} chars; there is room for a more descriptive title.`);
  if (!description) add("warning", "description-missing", "Missing meta description (Google will pick a snippet itself).");
  else if (description.length > 160) add("notice", "description-long", `Meta description has ${description.length} chars (~155 are shown).`);
  else if (description.length < 70) add("notice", "description-short", `Meta description has ${description.length} chars.`);
  if (!canonical) add("warning", "canonical-missing", "No canonical link.");
  else if (canonical.replace(/\/$/, "") !== finalUrl.replace(/\/$/, ""))
    add("notice", "canonical-other", `Canonical points to another URL: ${canonical}. Fine for duplicates; a problem if this page should rank.`);
  if (noindex) add("warning", "noindex", "Page is noindex (meta robots or X-Robots-Tag).");
  if (!lang) add("warning", "lang-missing", "<html> has no lang attribute.");
  if (!$('meta[name="viewport"]').length) add("error", "viewport-missing", "No viewport meta: page is not mobile friendly.");
  if (h1.length === 0) add("warning", "h1-missing", "No <h1>.");
  if (h1.length > 1) add("notice", "h1-multiple", `${h1.length} <h1> tags; one main heading is clearer.`);
  for (let i = 1; i < headings.length; i++)
    if (headings[i].level > headings[i - 1].level + 1) {
      add("notice", "heading-skip", `Heading level jumps from h${headings[i - 1].level} to h${headings[i].level} ("${headings[i].text.slice(0, 60)}").`);
      break;
    }
  if (hreflang.length) {
    if (!hreflang.some((h) => h.lang === "x-default")) add("notice", "hreflang-no-default", "hreflang set without x-default.");
    const self = hreflang.some((h) => h.href.replace(/\/$/, "") === (canonical ?? finalUrl).replace(/\/$/, ""));
    if (!self) add("warning", "hreflang-no-self", "hreflang set does not include this page itself.");
  }
  if (!og.title || !og.image) add("warning", "og-incomplete", "Open Graph title/image missing: shares on social and chat apps look poor.");
  if (!tw.card) add("notice", "twitter-card-missing", "No twitter:card.");
  if (ldErrors.length) add("error", "jsonld-invalid", `Invalid JSON-LD: ${ldErrors.join("; ")}`);
  if (!types.length) add("notice", "jsonld-missing", "No structured data (JSON-LD).");
  for (const i of ldIssues)
    add(i.severity === "error" ? "error" : "notice", i.severity === "error" ? "jsonld-required" : "jsonld-recommended", `${i.type}: ${i.message}`);
  if (missingAlt) add("warning", "img-alt-missing", `${missingAlt} image(s) without alt attribute.`);
  if (missingSize) add("notice", "img-size-missing", `${missingSize} image(s) without width/height (layout shift risk).`);
  if (wordCount < 80 && /<div id="(root|app|__next|__nuxt|svelte|q-app)"[^>]*>\s*<\/div>/i.test(body))
    add("warning", "client-rendered", "The server HTML is an empty app shell: content appears only after JavaScript runs. Google renders it later; most AI crawlers and link previews do not. Use SSR/SSG or prerendering for public pages.");
  else if (wordCount < 250 && !noindex) add("notice", "thin-content", `Only ~${wordCount} words of visible text.`);

  const audit: PageAudit = {
    url,
    finalUrl,
    status: res.status,
    redirected: res.redirected,
    timeMs,
    contentType: res.headers.get("content-type") ?? "",
    xRobotsTag,
    lang,
    title,
    description,
    canonical,
    robots,
    indexable: res.status < 400 && !noindex,
    hreflang,
    h1,
    headings: headings.slice(0, 40),
    openGraph: og,
    twitter: tw,
    jsonLd: { types, errors: ldErrors, validation: ldIssues },
    images: { total: imgs.length, missingAlt, missingSize },
    links: { internal, external, nofollow },
    wordCount,
    issues,
  };
  return { audit, internalLinks: [...internalLinks], externalLinks: [...externalLinks], text, jsonLdBlocks: ldBlocks };
}

/** robots.txt: regras para todos os robôs/Googlebot e os sitemaps declarados. */
export async function readRobots(origin: string) {
  const { res, body } = await fetchText(`${origin}/robots.txt`, "text/plain");
  if (!res.ok) return { status: res.status, sitemaps: [] as string[], blocksAll: false, body: "" };
  const sitemaps = [...body.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
  const blocksAll = !isAllowed(body, "Googlebot", "/").allowed;
  return { status: res.status, sitemaps, blocksAll, body: body.slice(0, 4000) };
}

/** URLs de um sitemap (segue sitemap index), até `limit`. */
export async function sitemapUrls(sitemap: string, limit = 500): Promise<string[]> {
  const out: string[] = [];
  const queue = [sitemap];
  const seen = new Set<string>();
  while (queue.length && out.length < limit) {
    const sm = queue.shift()!;
    if (seen.has(sm)) continue;
    seen.add(sm);
    const { res, body } = await fetchText(sm, "application/xml,text/xml");
    if (!res.ok) continue;
    const locs = [...body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
    if (/<sitemapindex/i.test(body)) queue.push(...locs);
    else out.push(...locs);
  }
  return [...new Set(out)].slice(0, limit);
}

/** Roda fn em no máximo n itens ao mesmo tempo, mantendo a ordem dos resultados. */
export async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>) {
  const out: R[] = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

/** Audita o site a partir do sitemap: problemas por página e problemas entre páginas. */
export async function auditSite(siteUrl: string, opts: { limit?: number; sitemap?: string; concurrency?: number } = {}) {
  const origin = new URL(siteUrl).origin;
  const robots = await readRobots(origin);
  const sitemap = opts.sitemap ?? robots.sitemaps[0] ?? `${origin}/sitemap.xml`;
  const urls = await sitemapUrls(sitemap, opts.limit ?? 100);
  const siteIssues: Issue[] = [];
  if (robots.status >= 400) siteIssues.push({ severity: "warning", code: "robots-missing", message: `robots.txt returned ${robots.status}.` });
  if (robots.blocksAll) siteIssues.push({ severity: "error", code: "robots-blocks-all", message: "robots.txt disallows the whole site." });
  if (!robots.sitemaps.length) siteIssues.push({ severity: "notice", code: "robots-no-sitemap", message: "robots.txt does not declare a Sitemap." });
  if (!urls.length) siteIssues.push({ severity: "error", code: "sitemap-empty", message: `No URLs found in ${sitemap}.` });

  const pages = await pool(urls, opts.concurrency ?? 4, async (u) => {
    try {
      return await auditPage(u);
    } catch (e) {
      return { url: u, error: (e as Error).message };
    }
  });
  const ok = pages.filter((p): p is PageAudit => !("error" in p));

  // Entre páginas: duplicados, páginas do sitemap que não deveriam estar lá, hreflang sem volta
  const dup = (key: (p: PageAudit) => string | null, code: string, label: string) => {
    const by = new Map<string, string[]>();
    for (const p of ok) {
      const k = key(p);
      if (k) by.set(k, [...(by.get(k) ?? []), p.finalUrl]);
    }
    // Versões de idioma da mesma página (ligadas por hreflang) podem ter o mesmo título, ex.: "DevOps"
    const norm = (u: string) => u.replace(/\/$/, "");
    const alternates = new Map(ok.map((p) => [norm(p.finalUrl), new Set(p.hreflang.map((h) => norm(h.href)))]));
    const sameDocument = (list: string[]) => list.every((a) => list.every((b) => a === b || alternates.get(norm(a))?.has(norm(b))));
    for (const [k, list] of by)
      if (list.length > 1 && !sameDocument(list)) siteIssues.push({ severity: "warning", code, message: `${label} "${k.slice(0, 80)}" used by ${list.length} pages: ${list.slice(0, 5).join(", ")}` });
  };
  dup((p) => p.title, "duplicate-title", "Title");
  dup((p) => p.description, "duplicate-description", "Description");
  for (const p of ok) {
    if (!p.indexable) siteIssues.push({ severity: "warning", code: "sitemap-non-indexable", message: `In sitemap but not indexable (${p.status}${p.robots ? `, ${p.robots}` : ""}): ${p.url}` });
    if (p.redirected) siteIssues.push({ severity: "warning", code: "sitemap-redirect", message: `Sitemap lists a redirecting URL: ${p.url} → ${p.finalUrl}` });
  }
  const byUrl = new Map(ok.map((p) => [p.finalUrl.replace(/\/$/, ""), p]));
  for (const p of ok)
    for (const h of p.hreflang) {
      const target = byUrl.get(h.href.replace(/\/$/, ""));
      const self = p.finalUrl.replace(/\/$/, "");
      if (target && target !== p && !target.hreflang.some((x) => x.href.replace(/\/$/, "") === self))
        siteIssues.push({ severity: "warning", code: "hreflang-not-reciprocal", message: `${p.finalUrl} → ${target.finalUrl} (${h.lang}) has no return link.` });
    }

  const count = (s: Severity) => ok.reduce((n, p) => n + p.issues.filter((i) => i.severity === s).length, 0);
  const codes = new Map<string, number>();
  for (const p of ok) for (const i of p.issues) codes.set(i.code, (codes.get(i.code) ?? 0) + 1);
  return {
    origin,
    sitemap,
    robots: { status: robots.status, sitemaps: robots.sitemaps, blocksAll: robots.blocksAll },
    audited: ok.length,
    failed: pages.filter((p) => "error" in p),
    totals: { errors: count("error"), warnings: count("warning"), notices: count("notice") },
    topIssues: [...codes].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([code, pagesAffected]) => ({ code, pagesAffected })),
    siteIssues,
    pages: ok.map((p) => ({ url: p.finalUrl, status: p.status, title: p.title, issues: p.issues })),
  };
}
