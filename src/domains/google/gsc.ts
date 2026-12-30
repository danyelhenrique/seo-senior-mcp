import { enc, gapi } from "../../core/google.js";

const WM = "https://www.googleapis.com/webmasters/v3";

export interface Row {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
/** Período terminando 3 dias atrás (os dados do Search Console chegam com atraso). */
export function range(days: number, offsetDays = 0) {
  const end = new Date(Date.now() - (3 + offsetDays) * 86_400_000);
  const start = new Date(end.getTime() - (days - 1) * 86_400_000);
  return { startDate: iso(start), endDate: iso(end) };
}

export const listSites = () =>
  gapi<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>("GET", `${WM}/sites`).then((r) => r.siteEntry ?? []);

export async function searchAnalytics(
  siteUrl: string,
  body: {
    startDate: string;
    endDate: string;
    dimensions?: string[];
    type?: string;
    dimensionFilterGroups?: unknown[];
    rowLimit?: number;
    startRow?: number;
    dataState?: string;
  },
) {
  const r = await gapi<{ rows?: Row[] }>("POST", `${WM}/sites/${enc(siteUrl)}/searchAnalytics/query`, body);
  return r.rows ?? [];
}

export const inspectUrl = (siteUrl: string, inspectionUrl: string, languageCode = "en-US") =>
  gapi<Record<string, unknown>>("POST", "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
    inspectionUrl,
    siteUrl,
    languageCode,
  });

export const listSitemaps = (siteUrl: string) =>
  gapi<{ sitemap?: unknown[] }>("GET", `${WM}/sites/${enc(siteUrl)}/sitemaps`).then((r) => r.sitemap ?? []);

export const submitSitemap = (siteUrl: string, feedpath: string) =>
  gapi<unknown>("PUT", `${WM}/sites/${enc(siteUrl)}/sitemaps/${enc(feedpath)}`);

/**
 * CTR esperado por posição (curva média de CTR orgânico em desktop+mobile; valores
 * conservadores). Só serve para achar páginas com título/descrição pouco atraentes.
 */
const EXPECTED_CTR = [0, 0.28, 0.15, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018];
const expectedCtr = (pos: number) => EXPECTED_CTR[Math.min(Math.max(Math.round(pos), 1), 10)] ?? 0.01;

/**
 * O que um SEO sênior olha primeiro no Search Console:
 * - striking distance: consultas na posição 4–20 com impressões (um empurrão leva à página 1/top 3);
 * - CTR baixo para a posição: título/descrição a reescrever;
 * - canibalização: mesma consulta dividida entre várias páginas;
 * - páginas em queda: cliques do período atual contra o anterior.
 */
export async function opportunities(siteUrl: string, days = 28, minImpressions = 50) {
  const cur = range(days);
  const prev = range(days, days);
  const [qp, pagesNow, pagesBefore] = await Promise.all([
    searchAnalytics(siteUrl, { ...cur, dimensions: ["query", "page"], rowLimit: 5000 }),
    searchAnalytics(siteUrl, { ...cur, dimensions: ["page"], rowLimit: 1000 }),
    searchAnalytics(siteUrl, { ...prev, dimensions: ["page"], rowLimit: 1000 }),
  ]);

  const striking = qp
    .filter((r) => r.position >= 4 && r.position <= 20 && r.impressions >= minImpressions)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 30)
    .map((r) => ({ query: r.keys[0], page: r.keys[1], position: +r.position.toFixed(1), impressions: r.impressions, clicks: r.clicks }));

  const lowCtr = qp
    .filter((r) => r.position <= 10 && r.impressions >= minImpressions && r.ctr < expectedCtr(r.position) * 0.5)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 30)
    .map((r) => ({
      query: r.keys[0],
      page: r.keys[1],
      position: +r.position.toFixed(1),
      ctr: +(r.ctr * 100).toFixed(2),
      expectedCtr: +(expectedCtr(r.position) * 100).toFixed(1),
      impressions: r.impressions,
    }));

  const byQuery = new Map<string, Row[]>();
  for (const r of qp) if (r.impressions >= 10) byQuery.set(r.keys[0], [...(byQuery.get(r.keys[0]) ?? []), r]);
  const cannibalization = [...byQuery]
    .filter(([, rows]) => rows.length > 1)
    .map(([query, rows]) => ({
      query,
      impressions: rows.reduce((n, r) => n + r.impressions, 0),
      pages: rows.sort((a, b) => b.impressions - a.impressions).map((r) => ({ page: r.keys[1], position: +r.position.toFixed(1), impressions: r.impressions })),
    }))
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 20);

  const before = new Map(pagesBefore.map((r) => [r.keys[0], r]));
  const declining = pagesNow
    .map((r) => ({ page: r.keys[0], clicks: r.clicks, previousClicks: before.get(r.keys[0])?.clicks ?? 0 }))
    .concat(pagesBefore.filter((r) => !pagesNow.some((n) => n.keys[0] === r.keys[0])).map((r) => ({ page: r.keys[0], clicks: 0, previousClicks: r.clicks })))
    .filter((r) => r.previousClicks >= 10 && r.clicks < r.previousClicks * 0.7)
    .sort((a, b) => b.previousClicks - b.clicks - (a.previousClicks - a.clicks))
    .slice(0, 20);

  const totals = pagesNow.reduce((t, r) => ({ clicks: t.clicks + r.clicks, impressions: t.impressions + r.impressions }), { clicks: 0, impressions: 0 });
  const totalsBefore = pagesBefore.reduce((t, r) => ({ clicks: t.clicks + r.clicks, impressions: t.impressions + r.impressions }), { clicks: 0, impressions: 0 });
  return { period: cur, previousPeriod: prev, totals, totalsBefore, striking, lowCtr, cannibalization, declining };
}
