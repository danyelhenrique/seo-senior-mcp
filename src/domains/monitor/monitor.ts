import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { auditPage, pool, readRobots, sitemapUrls, type PageAudit } from "../audit/audit.js";
import { config } from "../../core/config.js";
import { range, searchAnalytics } from "../google/gsc.js";

/* ---------------- Core Web Vitals: histórico (CrUX History API) ---------------- */

/** Até 40 semanas de p75 de LCP, INP e CLS de usuários reais (precisa de uma API key gratuita). */
export async function cruxHistory(target: string, formFactor: "PHONE" | "DESKTOP" | "ALL_FORM_FACTORS" = "PHONE") {
  const key = process.env.CRUX_API_KEY || config.pagespeedKey;
  if (!key) throw new Error("Set CRUX_API_KEY (or PAGESPEED_API_KEY) with the Chrome UX Report API enabled in your Google Cloud project.");
  const isOrigin = new URL(target).pathname === "/" && !target.endsWith("/index");
  const body = {
    ...(isOrigin ? { origin: new URL(target).origin } : { url: target }),
    ...(formFactor === "ALL_FORM_FACTORS" ? {} : { formFactor }),
    metrics: ["largest_contentful_paint", "interaction_to_next_paint", "cumulative_layout_shift"],
  };
  const res = await fetch(`https://chromeuxreport.googleapis.com/v1/records:queryHistoryRecord?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as Record<string, any>;
  if (res.status === 404) return { target, formFactor, noData: true, note: "Not enough Chrome traffic for this URL/origin in CrUX. Try the origin or ALL_FORM_FACTORS." };
  if (!res.ok) throw new Error(`CrUX ${res.status}: ${data?.error?.message ?? ""}`);
  const periods = (data.record?.collectionPeriods ?? []) as { lastDate: { year: number; month: number; day: number } }[];
  const weeks = periods.map((p) => `${p.lastDate.year}-${String(p.lastDate.month).padStart(2, "0")}-${String(p.lastDate.day).padStart(2, "0")}`);
  const metrics = Object.fromEntries(
    Object.entries((data.record?.metrics ?? {}) as Record<string, { percentilesTimeseries?: { p75s: (number | string | null)[] } }>).map(([k, v]) => {
      const p75 = (v.percentilesTimeseries?.p75s ?? []).map((x) => (x === null ? null : Number(x)));
      const valid = p75.filter((x): x is number => x !== null);
      return [k, { first: valid[0] ?? null, last: valid.at(-1) ?? null, trend: valid.length > 1 ? +(valid.at(-1)! - valid[0]).toFixed(3) : 0, p75 }];
    }),
  );
  return {
    target,
    formFactor,
    weeks,
    metrics,
    thresholds: { largest_contentful_paint: "good ≤ 2500 ms", interaction_to_next_paint: "good ≤ 200 ms", cumulative_layout_shift: "good ≤ 0.1" },
  };
}

/* ---------------- Fotos do site para comparar ao longo do tempo ---------------- */

interface Snapshot {
  takenAt: string;
  origin: string;
  pages: Record<string, { status: number; title: string | null; description: string | null; canonical: string | null; robots: string | null; indexable: boolean; h1: string[]; jsonLd: string[]; issues: string[] }>;
  gsc?: { clicks: number; impressions: number; byPage: Record<string, { clicks: number; impressions: number; position: number }> };
}

const dirFor = (origin: string) => {
  const d = join(config.home, "snapshots", new URL(origin).host);
  mkdirSync(d, { recursive: true });
  return d;
};

/** Guarda uma foto: auditoria das páginas do sitemap (+ desempenho do Search Console, se houver). */
export async function takeSnapshot(siteUrl: string, opts: { limit?: number; gscSite?: string }) {
  const origin = new URL(siteUrl).origin;
  const robots = await readRobots(origin);
  const urls = await sitemapUrls(robots.sitemaps[0] ?? `${origin}/sitemap.xml`, opts.limit ?? 100);
  const pages: Snapshot["pages"] = {};
  const totals = { errors: 0, warnings: 0, notices: 0 };
  const audits: (PageAudit | null)[] = [];
  for (let i = 0; i < urls.length; i += 4) audits.push(...(await Promise.all(urls.slice(i, i + 4).map((u) => auditPage(u).catch(() => null)))));
  for (const full of audits) {
    if (!full) continue;
    for (const i of full.issues) totals[i.severity === "error" ? "errors" : i.severity === "warning" ? "warnings" : "notices"]++;
    pages[full.finalUrl] = {
      status: full.status,
      title: full.title,
      description: full.description,
      canonical: full.canonical,
      robots: full.robots,
      indexable: full.indexable,
      h1: full.h1,
      jsonLd: full.jsonLd.types,
      issues: full.issues.map((i) => i.code),
    };
  }
  const snap: Snapshot = { takenAt: new Date().toISOString(), origin, pages };
  if (opts.gscSite) {
    const rows = await searchAnalytics(opts.gscSite, { ...range(28), dimensions: ["page"], rowLimit: 1000 });
    snap.gsc = {
      clicks: rows.reduce((n, r) => n + r.clicks, 0),
      impressions: rows.reduce((n, r) => n + r.impressions, 0),
      byPage: Object.fromEntries(rows.map((r) => [r.keys[0], { clicks: r.clicks, impressions: r.impressions, position: +r.position.toFixed(1) }])),
    };
  }
  const file = join(dirFor(origin), `${snap.takenAt.replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(snap));
  return { saved: file, pages: Object.keys(pages).length, gsc: snap.gsc ? { clicks: snap.gsc.clicks, impressions: snap.gsc.impressions } : null, totals };
}

/** Compara as duas últimas fotos (ou duas informadas): o que mudou, quebrou ou caiu. */
export function compareSnapshots(siteUrl: string) {
  const dir = dirFor(new URL(siteUrl).origin);
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  if (files.length < 2) return { snapshots: files.length, note: "Take at least two snapshots (seo_snapshot) to compare." };
  const [a, b] = files.slice(-2).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Snapshot);
  const changes: { url: string; field: string; before: unknown; after: unknown }[] = [];
  for (const [url, now] of Object.entries(b.pages)) {
    const was = a.pages[url];
    if (!was) continue;
    for (const f of ["status", "title", "description", "canonical", "robots", "indexable"] as const)
      if (JSON.stringify(was[f]) !== JSON.stringify(now[f])) changes.push({ url, field: f, before: was[f], after: now[f] });
    const lostLd = was.jsonLd.filter((t) => !now.jsonLd.includes(t));
    if (lostLd.length) changes.push({ url, field: "jsonLd", before: was.jsonLd, after: now.jsonLd });
  }
  const newIssues = Object.entries(b.pages).flatMap(([url, p]) => p.issues.filter((i) => !(a.pages[url]?.issues ?? []).includes(i)).map((issue) => ({ url, issue })));
  const resolved = Object.entries(a.pages).flatMap(([url, p]) => p.issues.filter((i) => b.pages[url] && !b.pages[url].issues.includes(i)).map((issue) => ({ url, issue })));
  const gsc =
    a.gsc && b.gsc
      ? {
          clicks: { before: a.gsc.clicks, after: b.gsc.clicks },
          impressions: { before: a.gsc.impressions, after: b.gsc.impressions },
          biggestDrops: Object.entries(a.gsc.byPage)
            .map(([page, v]) => ({ page, before: v.clicks, after: b.gsc!.byPage[page]?.clicks ?? 0 }))
            .filter((x) => x.before - x.after >= 5)
            .sort((x, y) => y.before - y.after - (x.before - x.after))
            .slice(0, 15),
        }
      : null;
  return {
    from: a.takenAt,
    to: b.takenAt,
    pagesAdded: Object.keys(b.pages).filter((u) => !a.pages[u]),
    pagesRemoved: Object.keys(a.pages).filter((u) => !b.pages[u]),
    changes,
    newIssues: newIssues.slice(0, 100),
    resolvedIssues: resolved.slice(0, 100),
    gsc,
  };
}

/* ---------------- Checagem para CI ---------------- */

export interface CheckResult {
  ok: boolean;
  failures: { url: string; rule: string; message: string }[];
  warnings: { url: string; rule: string; message: string }[];
  checked: number;
}

/** Regras que quebram o deploy: coisas que derrubam o tráfego de uma vez. */
function gate(p: PageAudit, baseline?: Record<string, Partial<PageAudit>>): CheckResult["failures"] {
  const f: CheckResult["failures"] = [];
  const add = (rule: string, message: string) => f.push({ url: p.url, rule, message });
  if (p.status >= 400) add("http-status", `HTTP ${p.status}`);
  if (!p.indexable && p.status < 400) add("noindex", `noindex (${p.robots ?? p.xRobotsTag})`);
  if (!p.title) add("title", "missing <title>");
  if (!p.canonical) add("canonical", "missing canonical");
  if (p.jsonLd.errors.length) add("jsonld", `invalid JSON-LD: ${p.jsonLd.errors.join("; ")}`);
  for (const i of p.issues) if (i.code === "jsonld-required" || i.code === "soft-404") add(i.code, i.message);
  const base = baseline?.[p.url];
  if (base) {
    if (base.canonical && base.canonical !== p.canonical) add("canonical-changed", `${base.canonical} → ${p.canonical}`);
    if (base.indexable && !p.indexable) add("became-noindex", "page was indexable in the baseline");
    if (base.hreflang?.length && !p.hreflang.length) add("hreflang-removed", "hreflang links disappeared");
    if (base.jsonLd?.types?.length && base.jsonLd.types.some((t) => !p.jsonLd.types.includes(t)))
      add("jsonld-removed", `structured data removed: ${base.jsonLd.types.filter((t) => !p.jsonLd.types.includes(t)).join(", ")}`);
  }
  return f;
}

export async function ciCheck(urls: string[], opts: { baselineFile?: string; writeBaseline?: string }) {
  const baseline = opts.baselineFile ? (JSON.parse(readFileSync(opts.baselineFile, "utf8")) as Record<string, Partial<PageAudit>>) : undefined;
  // Poucas requisições por vez: um WAF/rate limit (429) viraria falha falsa no deploy
  const audits = await pool(urls, 6, (u) => auditPage(u).catch((e) => ({ url: u, error: (e as Error).message }) as const));
  const failures: CheckResult["failures"] = [];
  const warnings: CheckResult["warnings"] = [];
  const snap: Record<string, Partial<PageAudit>> = {};
  for (const a of audits) {
    if ("error" in a) {
      failures.push({ url: a.url, rule: "fetch", message: a.error });
      continue;
    }
    failures.push(...gate(a, baseline));
    for (const i of a.issues) if (i.severity === "warning") warnings.push({ url: a.url, rule: i.code, message: i.message });
    snap[a.url] = { canonical: a.canonical, indexable: a.indexable, hreflang: a.hreflang, jsonLd: a.jsonLd, title: a.title };
  }
  if (opts.writeBaseline) writeFileSync(opts.writeBaseline, JSON.stringify(snap, null, 2));
  return { ok: failures.length === 0, failures, warnings, checked: urls.length } satisfies CheckResult;
}
