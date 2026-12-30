import { inspectPage, pool, readRobots, sitemapUrls, type InspectedPage } from "../audit/audit.js";
import { config } from "../../core/config.js";
import { range, searchAnalytics } from "../google/gsc.js";

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Palavras que não ajudam a decidir se um termo aparece no texto (pt, en, es). */
const STOP = new Set(
  "a o as os de da do das dos e em no na nos nas um uma para por com sem que como the of and to in for on with is are what how why de la el los las y en para por con que como".split(" "),
);
const terms = (q: string) => fold(q).split(/[^a-z0-9+#.]+/).filter((w) => w.length > 1 && !STOP.has(w));

/**
 * Otimização de uma página com dados reais: as consultas em que ela já aparece (Search Console)
 * contra o que está no título, na descrição, no H1/H2 e no texto. Aponta os termos que faltam
 * nos lugares que mais pesam.
 */
export async function optimizePage(siteUrl: string, pageUrl: string, days = 90) {
  const [rows, page] = await Promise.all([
    searchAnalytics(siteUrl, {
      ...range(days),
      dimensions: ["query"],
      dimensionFilterGroups: [{ filters: [{ dimension: "page", operator: "equals", expression: pageUrl }] }],
      rowLimit: 200,
    }),
    inspectPage(pageUrl),
  ]);
  const a = page.audit;
  const where = {
    title: fold(a.title ?? ""),
    description: fold(a.description ?? ""),
    h1: fold(a.h1.join(" ")),
    subheadings: fold(a.headings.filter((h) => h.level > 1).map((h) => h.text).join(" ")),
    body: fold(page.text),
  };
  const queries = rows
    .sort((x, y) => y.impressions - x.impressions)
    .slice(0, 30)
    .map((r) => {
      const t = terms(r.keys[0]);
      const missing = (field: keyof typeof where) => t.filter((w) => !where[field].includes(w));
      return {
        query: r.keys[0],
        impressions: r.impressions,
        clicks: r.clicks,
        ctr: +(r.ctr * 100).toFixed(2),
        position: +r.position.toFixed(1),
        missingIn: {
          title: missing("title"),
          description: missing("description"),
          h1: missing("h1"),
          subheadings: missing("subheadings"),
          body: missing("body"),
        },
      };
    });
  // Termos que aparecem em muitas consultas com impressão e não estão no título
  const weight = new Map<string, number>();
  for (const q of queries) for (const w of q.missingIn.title) weight.set(w, (weight.get(w) ?? 0) + q.impressions);
  return {
    page: pageUrl,
    current: { title: a.title, description: a.description, h1: a.h1, subheadings: a.headings.filter((h) => h.level === 2).map((h) => h.text), words: a.wordCount },
    totals: rows.reduce((t, r) => ({ clicks: t.clicks + r.clicks, impressions: t.impressions + r.impressions }), { clicks: 0, impressions: 0 }),
    queries,
    termsMissingFromTitle: [...weight].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([term, impressions]) => ({ term, impressions })),
    onPageIssues: a.issues,
    guidance:
      "Rewrite the title around the main query (front-load it, keep ~55 chars), use the description to promise what the searcher wants, cover missing subtopics as H2 sections, and only add terms where they read naturally.",
  };
}

/* ---------------- Ideias de pauta (autocomplete) ---------------- */

const QUESTION_PREFIX: Record<string, string[]> = {
  pt: ["como", "o que é", "por que", "qual", "quando", "melhor", "vs"],
  en: ["how to", "what is", "why", "which", "when", "best", "vs"],
  es: ["cómo", "qué es", "por qué", "cuál", "cuándo", "mejor", "vs"],
};

async function suggest(q: string, hl: string, gl: string) {
  const u = `https://suggestqueries.google.com/complete/search?client=firefox&hl=${encodeURIComponent(hl)}&gl=${encodeURIComponent(gl)}&q=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(u, { headers: { "User-Agent": config.userAgent }, signal: AbortSignal.timeout(10_000) });
    const data = (await res.json()) as [string, string[]];
    return data[1] ?? [];
  } catch {
    return [];
  }
}

/**
 * Ideias de pauta pelo autocomplete do Google (o que as pessoas digitam), expandidas com
 * letras e perguntas. Com `siteUrl`, separa o que o site já cobre (já aparece no Search
 * Console) do que é lacuna. Não traz volume de busca (isso exige o Keyword Planner do Ads).
 */
export async function keywordIdeas(seed: string, opts: { lang?: string; country?: string; siteUrl?: string; deep?: boolean }) {
  const lang = (opts.lang ?? "en").slice(0, 2);
  const hl = opts.lang ?? "en";
  const gl = opts.country ?? (lang === "pt" ? "br" : "us");
  const prefixes = QUESTION_PREFIX[lang] ?? QUESTION_PREFIX.en;
  const queries = [seed, ...prefixes.map((p) => (p === "vs" ? `${seed} vs` : `${p} ${seed}`))];
  if (opts.deep) queries.push(..."abcdefghijklmnopqrstuvwxyz".split("").map((c) => `${seed} ${c}`));
  const all = new Set<string>();
  for (const q of queries) for (const s of await suggest(q, hl, gl)) all.add(s.toLowerCase());
  const ideas = [...all].filter((s) => s !== seed.toLowerCase());
  const questions = ideas.filter((s) => prefixes.some((p) => p !== "vs" && s.startsWith(p)));

  if (!opts.siteUrl) return { seed, lang: hl, country: gl, count: ideas.length, questions, ideas };
  const rows = await searchAnalytics(opts.siteUrl, {
    ...range(90),
    dimensions: ["query"],
    dimensionFilterGroups: [{ filters: [{ dimension: "query", operator: "contains", expression: terms(seed)[0] ?? seed }] }],
    rowLimit: 1000,
  });
  const ranking = new Map(rows.map((r) => [r.keys[0].toLowerCase(), r]));
  const covered = ideas
    .filter((i) => ranking.has(i))
    .map((i) => ({ query: i, position: +ranking.get(i)!.position.toFixed(1), impressions: ranking.get(i)!.impressions }));
  return {
    seed,
    lang: hl,
    country: gl,
    count: ideas.length,
    covered,
    gaps: ideas.filter((i) => !ranking.has(i)),
    questions,
    note: "Gaps are searches people type where the site gets no impressions yet: candidates for new posts or new H2 sections.",
  };
}

/* ---------------- Crawl: links internos, órfãs, profundidade, links quebrados ---------------- */

async function status(url: string) {
  try {
    let res = await fetch(url, { method: "HEAD", redirect: "manual", headers: { "User-Agent": config.userAgent }, signal: AbortSignal.timeout(15_000) });
    // Alguns servidores não aceitam HEAD
    if (res.status === 405 || res.status === 403)
      res = await fetch(url, { method: "GET", redirect: "manual", headers: { "User-Agent": config.userAgent }, signal: AbortSignal.timeout(15_000) });
    return { status: res.status, location: res.headers.get("location") };
  } catch (e) {
    return { status: 0, location: null, error: (e as Error).message };
  }
}

const norm = (u: string) => u.replace(/\/$/, "");

/**
 * Rastreia o site a partir da home e do sitemap: links internos por página (entrada/saída),
 * páginas órfãs (no sitemap, sem nenhum link vindo de outra página), profundidade em cliques,
 * links internos quebrados ou redirecionados, links externos quebrados (opcional) e sugestões
 * de links internos entre páginas do mesmo assunto.
 */
export async function linkAnalysis(siteUrl: string, opts: { limit?: number; checkExternal?: boolean }) {
  const origin = new URL(siteUrl).origin;
  const limit = opts.limit ?? 200;
  const robots = await readRobots(origin);
  const inSitemap = new Set((await sitemapUrls(robots.sitemaps[0] ?? `${origin}/sitemap.xml`, limit)).map(norm));

  // BFS a partir da home (profundidade = cliques), completando com o sitemap
  const pages = new Map<string, InspectedPage>();
  const depth = new Map<string, number>([[norm(`${origin}/`), 0]]);
  const queue = [norm(`${origin}/`)];
  // Tudo que já foi tentado (abriu ou falhou): sem isso uma URL do sitemap que falha volta à fila para sempre
  const attempted = new Set<string>();
  const skip = /\.(png|jpe?g|gif|webp|avif|svg|pdf|zip|xml|txt|json|mp3|mp4|css|js)$/i;
  while (queue.length && attempted.size < limit) {
    const batch = queue.splice(0, 4);
    await Promise.all(
      batch.map(async (u) => {
        if (attempted.has(u)) return;
        attempted.add(u);
        try {
          const p = await inspectPage(u);
          pages.set(u, p);
          for (const l of p.internalLinks) {
            const n = norm(l.split("?")[0]);
            if (skip.test(n) || depth.has(n)) continue;
            depth.set(n, (depth.get(u) ?? 0) + 1);
            queue.push(n);
          }
        } catch {
          // Página que não abre: aparece em brokenInternal
        }
      }),
    );
    if (!queue.length) for (const s of inSitemap) if (!attempted.has(s) && !queue.includes(s) && attempted.size + queue.length < limit) queue.push(s);
  }

  const inlinks = new Map<string, Set<string>>();
  for (const [from, p] of pages)
    for (const l of p.internalLinks) {
      const to = norm(l.split("?")[0]);
      if (to === from) continue;
      if (!inlinks.has(to)) inlinks.set(to, new Set());
      inlinks.get(to)!.add(from);
    }

  // Links internos que não são páginas 200 rastreadas: confere o status
  const targets = [...inlinks.keys()].filter((t) => !pages.has(t) && !skip.test(t)).slice(0, 300);
  const checked = await pool(targets, 6, async (t) => ({ url: t, ...(await status(t)), linkedFrom: [...inlinks.get(t)!].slice(0, 5) }));
  const brokenInternal = checked.filter((c) => c.status === 0 || c.status >= 400);
  const redirectingInternal = checked.filter((c) => c.status >= 300 && c.status < 400);

  let brokenExternal: { url: string; status: number; linkedFrom: string[] }[] = [];
  if (opts.checkExternal) {
    const ext = new Map<string, string[]>();
    for (const [from, p] of pages) for (const e of p.externalLinks) ext.set(e, [...(ext.get(e) ?? []), from]);
    const list = [...ext].slice(0, 300);
    const res = await pool(list, 6, async ([url, from]) => ({ url, status: (await status(url)).status, linkedFrom: from.slice(0, 5) }));
    // 401/403/429 costumam ser bloqueio de robô, não link quebrado
    brokenExternal = res.filter((r) => r.status === 0 || r.status === 404 || r.status === 410 || r.status >= 500);
  }

  const orphans = [...inSitemap].filter((u) => !(inlinks.get(u)?.size ?? 0));
  const deep = [...depth].filter(([u, d]) => d > 3 && pages.has(u)).map(([url, d]) => ({ url, clicks: d }));

  // Sugestões: páginas com poucos links de entrada e outras que falam do mesmo assunto sem linkar
  const weak = [...pages.keys()].filter((u) => u !== norm(`${origin}/`) && (inlinks.get(u)?.size ?? 0) <= 2);
  const suggestions: { target: string; title: string | null; addLinkFrom: string[] }[] = [];
  for (const u of weak.slice(0, 30)) {
    const p = pages.get(u)!;
    const key = terms(p.audit.title ?? "").filter((w) => w.length > 3).slice(0, 5);
    if (key.length < 2) continue;
    const from = [...pages]
      .filter(([v, q]) => v !== u && !q.internalLinks.some((l) => norm(l.split("?")[0]) === u))
      .map(([v, q]) => ({ v, score: key.filter((w) => fold(q.text).includes(w)).length }))
      .filter((x) => x.score >= Math.min(3, key.length))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.v);
    if (from.length) suggestions.push({ target: u, title: p.audit.title, addLinkFrom: from });
  }

  return {
    crawled: pages.size,
    sitemapUrls: inSitemap.size,
    orphans,
    deepPages: deep,
    lowInlinks: weak.map((u) => ({ url: u, inlinks: inlinks.get(u)?.size ?? 0 })).slice(0, 50),
    brokenInternal,
    redirectingInternal,
    brokenExternal,
    internalLinkSuggestions: suggestions,
  };
}
