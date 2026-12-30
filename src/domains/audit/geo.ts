import { inspectPage, sitemapUrls } from "./audit.js";
import { config } from "../../core/config.js";
import { isAllowed, parseRobots } from "./robots.js";

/** Robôs de IA mais comuns: quem treina modelos e quem busca/cita em tempo real. */
const AI_BOTS: { ua: string; owner: string; purpose: "search" | "training" | "user" }[] = [
  { ua: "OAI-SearchBot", owner: "OpenAI", purpose: "search" },
  { ua: "ChatGPT-User", owner: "OpenAI", purpose: "user" },
  { ua: "GPTBot", owner: "OpenAI", purpose: "training" },
  { ua: "Claude-SearchBot", owner: "Anthropic", purpose: "search" },
  { ua: "Claude-User", owner: "Anthropic", purpose: "user" },
  { ua: "ClaudeBot", owner: "Anthropic", purpose: "training" },
  { ua: "PerplexityBot", owner: "Perplexity", purpose: "search" },
  { ua: "Perplexity-User", owner: "Perplexity", purpose: "user" },
  { ua: "Google-Extended", owner: "Google (Gemini)", purpose: "training" },
  { ua: "Applebot-Extended", owner: "Apple", purpose: "training" },
  { ua: "Bingbot", owner: "Microsoft (Bing, Copilot, ChatGPT search)", purpose: "search" },
  { ua: "CCBot", owner: "Common Crawl", purpose: "training" },
  { ua: "Bytespider", owner: "ByteDance", purpose: "training" },
  { ua: "meta-externalagent", owner: "Meta", purpose: "training" },
];

async function get(url: string, accept = "*/*") {
  try {
    const res = await fetch(url, { headers: { "User-Agent": config.userAgent, Accept: accept }, redirect: "follow", signal: AbortSignal.timeout(20_000) });
    return { status: res.status, type: res.headers.get("content-type") ?? "", body: await res.text() };
  } catch (e) {
    return { status: 0, type: "", body: "", error: (e as Error).message };
  }
}

/**
 * Prontidão para busca por IA (GEO): o site pode ser lido e citado por ChatGPT, Claude,
 * Perplexity, Gemini e Copilot? Confere robots.txt por robô, llms.txt, versão Markdown,
 * e sinais de autoria/data/estrutura nas páginas (que ajudam a ser citado).
 */
export async function aiReadiness(siteUrl: string, samplePages = 5) {
  const origin = new URL(siteUrl).origin;
  const [robots, llms, llmsFull] = await Promise.all([get(`${origin}/robots.txt`, "text/plain"), get(`${origin}/llms.txt`), get(`${origin}/llms-full.txt`)]);
  const bots = AI_BOTS.map((b) => {
    const r = robots.status === 200 ? isAllowed(robots.body, b.ua, "/") : { allowed: true, rule: null, group: null };
    return { bot: b.ua, owner: b.owner, purpose: b.purpose, allowed: r.allowed, rule: r.rule };
  });

  const { sitemaps } = parseRobots(robots.body);
  const urls = (await sitemapUrls(sitemaps[0] ?? `${origin}/sitemap.xml`, 500)).filter((u) => u.replace(/\/$/, "") !== origin);
  // Prefere páginas de conteúdo (posts, artigos) a listagens de tag/categoria/autor
  const listing = /\/(tags?|categor(y|ies|ia|ias)|authors?|autor(es)?|page|pagina|search|busca)(\/|$)/i;
  const content = urls.filter((u) => !listing.test(new URL(u).pathname));
  const pool = content.length >= samplePages ? content : urls;
  const sample = pool
    .map((u) => ({ u, depth: new URL(u).pathname.split("/").filter(Boolean).length }))
    .sort((a, b) => b.depth - a.depth)
    .slice(0, samplePages)
    .map((x) => x.u);
  const pages = await Promise.all(
    sample.map(async (u) => {
      const [p, md] = await Promise.all([inspectPage(u).catch(() => null), get(u, "text/markdown")]);
      const md2 = md.type.includes("markdown") ? md : await get(`${u.replace(/\/$/, "")}.md`, "text/markdown");
      const types = p?.audit.jsonLd.types ?? [];
      const ld = JSON.stringify(p?.jsonLdBlocks ?? []);
      return {
        url: u,
        markdown: md.type.includes("markdown") ? "Accept: text/markdown" : md2.status === 200 && md2.type.includes("markdown") ? ".md URL" : null,
        hasAuthor: /"author"\s*:/.test(ld),
        hasDates: /"date(Published|Modified)"\s*:/.test(ld),
        structuredData: types,
        faqOrHowTo: types.some((t) => ["FAQPage", "HowTo", "QAPage"].includes(t)),
        h2Count: p?.audit.headings.filter((h) => h.level === 2).length ?? 0,
        words: p?.audit.wordCount ?? 0,
      };
    }),
  );

  const recs: string[] = [];
  const blockedSearch = bots.filter((b) => b.purpose !== "training" && !b.allowed);
  if (blockedSearch.length) recs.push(`robots.txt blocks AI search/user agents (${blockedSearch.map((b) => b.bot).join(", ")}): the site cannot be cited by those assistants.`);
  const blockedTraining = bots.filter((b) => b.purpose === "training" && !b.allowed);
  if (blockedTraining.length) recs.push(`Training crawlers blocked: ${blockedTraining.map((b) => b.bot).join(", ")}. This is a business choice; it does not affect AI search citations.`);
  if (llms.status !== 200) recs.push("No /llms.txt: add an index of the site's key content for LLMs (llmstxt.org).");
  if (pages.length && pages.every((p) => !p.markdown)) recs.push("No Markdown version of pages: serve page.md or honor Accept: text/markdown so agents get clean text.");
  if (pages.some((p) => !p.hasAuthor)) recs.push("Some pages have no author in structured data: add Person (name, url, sameAs) to build E-E-A-T and attribution.");
  if (pages.some((p) => !p.hasDates)) recs.push("Some pages lack datePublished/dateModified: assistants prefer fresh, dated sources.");
  if (pages.some((p) => p.h2Count < 2 && p.words > 600)) recs.push("Long pages with few H2s: break content into question-like sections that can be quoted on their own.");
  if (!pages.some((p) => p.faqOrHowTo)) recs.push("No FAQ/HowTo blocks in the sample: short Q&A sections are easy for assistants to extract and cite.");

  return {
    origin,
    robotsTxt: robots.status,
    bots,
    llmsTxt: { status: llms.status, lines: llms.status === 200 ? llms.body.split("\n").length : 0 },
    llmsFullTxt: { status: llmsFull.status, kb: llmsFull.status === 200 ? Math.round(llmsFull.body.length / 1024) : 0 },
    pages,
    recommendations: recs,
  };
}
