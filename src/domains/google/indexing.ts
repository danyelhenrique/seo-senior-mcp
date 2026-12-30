import { randomBytes } from "node:crypto";
import { pool, readRobots, sitemapUrls } from "../audit/audit.js";
import { config } from "../../core/config.js";
import { inspectUrl } from "./gsc.js";

type Inspection = {
  inspectionResult?: {
    indexStatusResult?: {
      verdict?: string;
      coverageState?: string;
      robotsTxtState?: string;
      indexingState?: string;
      lastCrawlTime?: string;
      pageFetchState?: string;
      googleCanonical?: string;
      userCanonical?: string;
    };
  };
};

/**
 * Cobertura de indexação: inspeciona em lote as URLs do sitemap (cota do Google: 2.000/dia e
 * 600/min por propriedade) e agrupa pelo motivo de não estarem indexadas.
 */
export async function indexCoverage(siteUrl: string, opts: { sitemap?: string; urls?: string[]; limit?: number }) {
  let urls = opts.urls ?? [];
  if (!urls.length) {
    const origin = siteUrl.startsWith("sc-domain:") ? `https://${siteUrl.slice(10)}` : new URL(siteUrl).origin;
    const robots = await readRobots(origin);
    urls = await sitemapUrls(opts.sitemap ?? robots.sitemaps[0] ?? `${origin}/sitemap.xml`, opts.limit ?? 50);
  }
  urls = urls.slice(0, opts.limit ?? 50);
  const results = await pool(urls, 3, async (url) => {
    try {
      const r = (await inspectUrl(siteUrl, url)) as Inspection;
      const s = r.inspectionResult?.indexStatusResult ?? {};
      return {
        url,
        verdict: s.verdict ?? "UNKNOWN",
        coverageState: s.coverageState ?? "unknown",
        lastCrawlTime: s.lastCrawlTime ?? null,
        robotsTxtState: s.robotsTxtState,
        pageFetchState: s.pageFetchState,
        canonicalMismatch: !!(s.googleCanonical && s.userCanonical && s.googleCanonical !== s.userCanonical),
        googleCanonical: s.googleCanonical ?? null,
        userCanonical: s.userCanonical ?? null,
      };
    } catch (e) {
      return { url, verdict: "ERROR", coverageState: (e as Error).message };
    }
  });
  const byState = new Map<string, string[]>();
  for (const r of results) byState.set(r.coverageState, [...(byState.get(r.coverageState) ?? []), r.url]);
  const indexed = results.filter((r) => r.verdict === "PASS").length;
  return {
    inspected: results.length,
    indexed,
    notIndexed: results.length - indexed,
    byCoverageState: [...byState].map(([state, list]) => ({ state, count: list.length, urls: list.slice(0, 20) })).sort((a, b) => b.count - a.count),
    canonicalMismatches: results.filter((r) => "canonicalMismatch" in r && r.canonicalMismatch),
    notIndexedUrls: results.filter((r) => r.verdict !== "PASS"),
    hint:
      "Common states: 'Discovered - currently not indexed' (crawl budget/quality: improve internal links), 'Crawled - currently not indexed' (quality/duplication), 'Duplicate, Google chose different canonical' (fix canonicals), 'Excluded by noindex' (remove noindex if the page should rank).",
  };
}

/* ---------------- IndexNow (Bing, Yandex, Seznam, Naver…) ---------------- */

/** Gera uma chave IndexNow e diz onde publicar o arquivo dela no site. */
export function indexNowSetup(siteUrl: string) {
  const key = randomBytes(16).toString("hex");
  const origin = new URL(siteUrl).origin;
  return {
    key,
    keyFile: { path: `/${key}.txt`, url: `${origin}/${key}.txt`, content: key },
    env: `INDEXNOW_KEY=${key}`,
    steps: [
      `Serve a text file at ${origin}/${key}.txt whose only content is the key (e.g. public/${key}.txt in Next.js, Vite, Astro…).`,
      "Set INDEXNOW_KEY in the MCP server environment (and in the site's deploy, if the site pings IndexNow on publish).",
      "Deploy, then use indexnow_submit with the new/changed URLs.",
    ],
  };
}

export async function indexNowSubmit(urls: string[], key: string | undefined, confirm: boolean) {
  const k = key || process.env.INDEXNOW_KEY || "";
  if (!k) throw new Error("No IndexNow key. Run indexnow_setup first and set INDEXNOW_KEY.");
  if (!urls.length) throw new Error("No URLs.");
  const host = new URL(urls[0]).host;
  if (urls.some((u) => new URL(u).host !== host)) throw new Error("All URLs must be on the same host.");
  const keyLocation = `https://${host}/${k}.txt`;
  const check = await fetch(keyLocation, { headers: { "User-Agent": config.userAgent }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  const keyOk = !!check?.ok && (await check.text()).trim() === k;
  const plan = { host, keyLocation, keyFileReachable: keyOk, urls: urls.length };
  if (!keyOk) return { dryRun: true, ...plan, blocked: `Key file not found at ${keyLocation} (or content differs). Publish it first (see indexnow_setup).` };
  if (!confirm) return { dryRun: true, ...plan, sample: urls.slice(0, 10), next: "Call again with confirm: true to notify IndexNow engines." };
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: k, keyLocation, urlList: urls.slice(0, 10_000) }),
  });
  // 200 = aceito, 202 = aceito (chave ainda sendo validada)
  return { dryRun: false, ...plan, status: res.status, ok: res.status === 200 || res.status === 202, body: (await res.text()).slice(0, 500) };
}

/* ---------------- Bing Webmaster Tools (API key gratuita) ---------------- */

const BING = "https://ssl.bing.com/webmaster/api.svc/json";
function bingKey() {
  const k = process.env.BING_WEBMASTER_API_KEY;
  if (!k) throw new Error("Set BING_WEBMASTER_API_KEY (Bing Webmaster Tools → Settings → API access → API key).");
  return k;
}
async function bing<T>(method: string, params: Record<string, string> = {}, body?: unknown): Promise<T> {
  const q = new URLSearchParams({ ...params, apikey: bingKey() });
  const res = await fetch(`${BING}/${method}?${q}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json; charset=utf-8" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Bing ${res.status}: ${text.slice(0, 300)}`);
  const data = text ? (JSON.parse(text) as { d?: T }) : {};
  return (data.d ?? (data as T)) as T;
}

export const bingSites = () => bing<unknown[]>("GetUserSites");

/** Consultas no Bing (cliques, impressões, posição média). As datas vêm no formato /Date(ms)/. */
export async function bingQueryStats(siteUrl: string) {
  const rows = await bing<{ Query: string; Clicks: number; Impressions: number; AvgImpressionPosition: number; Date: string }[]>("GetQueryStats", { siteUrl });
  const byQuery = new Map<string, { clicks: number; impressions: number; position: number; n: number }>();
  for (const r of rows ?? []) {
    const q = byQuery.get(r.Query) ?? { clicks: 0, impressions: 0, position: 0, n: 0 };
    q.clicks += r.Clicks;
    q.impressions += r.Impressions;
    q.position += r.AvgImpressionPosition;
    q.n++;
    byQuery.set(r.Query, q);
  }
  return [...byQuery]
    .map(([query, v]) => ({ query, clicks: v.clicks, impressions: v.impressions, position: +(v.position / v.n).toFixed(1) }))
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 200);
}

export async function bingSubmitUrls(siteUrl: string, urls: string[], confirm: boolean) {
  const quota = await bing<{ DailyQuota: number; MonthlyQuota: number }>("GetUrlSubmissionQuota", { siteUrl }).catch(() => null);
  const plan = { siteUrl, urls: urls.length, quota };
  if (!confirm) return { dryRun: true, ...plan, sample: urls.slice(0, 10), next: "Call again with confirm: true to submit." };
  await bing("SubmitUrlBatch", {}, { siteUrl, urlList: urls });
  return { dryRun: false, ...plan, submitted: urls.length };
}
