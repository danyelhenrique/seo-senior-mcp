import { config } from "../../core/config.js";

type Audit = { id: string; title: string; score: number | null; displayValue?: string; details?: { overallSavingsMs?: number } };

/** PageSpeed Insights: Core Web Vitals reais (CrUX) + laboratório (Lighthouse). Não precisa de login. */
export async function pagespeed(url: string, strategy: "mobile" | "desktop" = "mobile") {
  const q = new URLSearchParams({ url, strategy });
  for (const c of ["performance", "seo", "accessibility", "best-practices"]) q.append("category", c);
  if (config.pagespeedKey) q.set("key", config.pagespeedKey);
  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(120_000) });
  const data = (await res.json()) as Record<string, any>;
  if (!res.ok) throw new Error(`PageSpeed ${res.status}: ${data?.error?.message ?? "error"}${res.status === 429 ? " (set PAGESPEED_API_KEY for a higher quota)" : ""}`);

  const field = (src: Record<string, any> | undefined) =>
    src?.metrics
      ? {
          overall: src.overall_category,
          metrics: Object.fromEntries(
            Object.entries(src.metrics as Record<string, { percentile: number; category: string }>).map(([k, v]) => [k, { p75: v.percentile, rating: v.category }]),
          ),
        }
      : null;
  const lh = data.lighthouseResult ?? {};
  const audits = Object.values(lh.audits ?? {}) as Audit[];
  const cats = Object.fromEntries(Object.entries(lh.categories ?? {}).map(([k, v]) => [k, Math.round(((v as { score: number }).score ?? 0) * 100)]));
  const lab = Object.fromEntries(
    ["largest-contentful-paint", "cumulative-layout-shift", "total-blocking-time", "first-contentful-paint", "speed-index"].map((id) => [
      id,
      lh.audits?.[id]?.displayValue ?? null,
    ]),
  );
  // As oportunidades com maior economia de tempo e as auditorias de SEO que falharam
  const opportunities = audits
    .filter((a) => (a.details?.overallSavingsMs ?? 0) > 100)
    .sort((a, b) => (b.details?.overallSavingsMs ?? 0) - (a.details?.overallSavingsMs ?? 0))
    .slice(0, 10)
    .map((a) => ({ id: a.id, title: a.title, savingsMs: Math.round(a.details!.overallSavingsMs!) }));
  const seoIds = new Set(((lh.categories?.seo?.auditRefs ?? []) as { id: string }[]).map((r) => r.id));
  const failedSeo = audits.filter((a) => seoIds.has(a.id) && a.score !== null && a.score < 1).map((a) => ({ id: a.id, title: a.title }));
  return {
    url,
    strategy,
    scores: cats,
    fieldData: { page: field(data.loadingExperience), origin: field(data.originLoadingExperience) },
    lab,
    opportunities,
    failedSeoAudits: failedSeo,
  };
}
