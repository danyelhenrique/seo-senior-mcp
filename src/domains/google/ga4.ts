import { gapi } from "../../core/google.js";

const ADMIN = "https://analyticsadmin.googleapis.com/v1beta";
const DATA = "https://analyticsdata.googleapis.com/v1beta";

const prop = (p: string) => (p.startsWith("properties/") ? p : `properties/${p}`);

export async function listProperties() {
  const r = await gapi<{ accountSummaries?: { account: string; displayName: string; propertySummaries?: { property: string; displayName: string }[] }[] }>(
    "GET",
    `${ADMIN}/accountSummaries`,
    undefined,
    { pageSize: 200 },
  );
  return (r.accountSummaries ?? []).flatMap((a) =>
    (a.propertySummaries ?? []).map((p) => ({ account: a.displayName, property: p.property, name: p.displayName })),
  );
}

/** Fluxos de dados web (o "G-XXXX" usado no site/GTM). */
export async function dataStreams(property: string) {
  const r = await gapi<{ dataStreams?: { name: string; displayName: string; type: string; webStreamData?: { measurementId: string; defaultUri: string } }[] }>(
    "GET",
    `${ADMIN}/${prop(property)}/dataStreams`,
  );
  return (r.dataStreams ?? []).map((s) => ({ name: s.name, displayName: s.displayName, type: s.type, measurementId: s.webStreamData?.measurementId, url: s.webStreamData?.defaultUri }));
}

export async function runReport(
  property: string,
  q: { dimensions: string[]; metrics: string[]; startDate: string; endDate: string; limit?: number; orderByMetric?: string; dimensionFilter?: unknown },
) {
  const r = await gapi<{ dimensionHeaders?: { name: string }[]; metricHeaders?: { name: string }[]; rows?: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[]; rowCount?: number }>(
    "POST",
    `${DATA}/${prop(property)}:runReport`,
    {
      dimensions: q.dimensions.map((name) => ({ name })),
      metrics: q.metrics.map((name) => ({ name })),
      dateRanges: [{ startDate: q.startDate, endDate: q.endDate }],
      limit: q.limit ?? 100,
      dimensionFilter: q.dimensionFilter,
      orderBys: q.orderByMetric ? [{ metric: { metricName: q.orderByMetric }, desc: true }] : undefined,
    },
  );
  const dims = (r.dimensionHeaders ?? []).map((h) => h.name);
  const mets = (r.metricHeaders ?? []).map((h) => h.name);
  return {
    rowCount: r.rowCount ?? 0,
    rows: (r.rows ?? []).map((row) =>
      Object.fromEntries([
        ...row.dimensionValues.map((v, i) => [dims[i], v.value]),
        ...row.metricValues.map((v, i) => [mets[i], Number(v.value)]),
      ]),
    ),
  };
}

/** Páginas de entrada da busca orgânica: o que o tráfego do Google faz depois de chegar. */
export const organicLandingPages = (property: string, startDate: string, endDate: string, limit = 50) =>
  runReport(property, {
    dimensions: ["landingPagePlusQueryString"],
    metrics: ["sessions", "engagementRate", "averageSessionDuration", "keyEvents"],
    startDate,
    endDate,
    limit,
    orderByMetric: "sessions",
    dimensionFilter: { filter: { fieldName: "sessionDefaultChannelGroup", stringFilter: { value: "Organic Search" } } },
  });

/** Marca um evento como evento-chave (conversão). Sem confirm, só mostra o plano. */
export async function createKeyEvent(property: string, eventName: string, confirm: boolean) {
  const { keyEvents = [] } = await gapi<{ keyEvents?: { eventName: string }[] }>("GET", `${ADMIN}/${prop(property)}/keyEvents`);
  if (keyEvents.some((k) => k.eventName === eventName)) return { dryRun: !confirm, alreadyExists: true, eventName };
  const plan = { action: "create key event", property: prop(property), eventName, countingMethod: "ONCE_PER_EVENT" };
  if (!confirm) return { dryRun: true, ...plan, next: "Call again with confirm: true to create it." };
  const created = await gapi<unknown>("POST", `${ADMIN}/${prop(property)}/keyEvents`, { eventName, countingMethod: "ONCE_PER_EVENT" });
  return { dryRun: false, ...plan, created };
}

/** Registra um parâmetro de evento como dimensão personalizada (para aparecer nos relatórios). */
export async function createCustomDimension(property: string, parameterName: string, displayName: string, confirm: boolean) {
  const { customDimensions = [] } = await gapi<{ customDimensions?: { parameterName: string; scope: string }[] }>("GET", `${ADMIN}/${prop(property)}/customDimensions`);
  if (customDimensions.some((d) => d.parameterName === parameterName && d.scope === "EVENT")) return { dryRun: !confirm, alreadyExists: true, parameterName };
  const body = { parameterName, displayName, scope: "EVENT", description: "Created by seo-senior-mcp" };
  if (!confirm) return { dryRun: true, action: "create custom dimension", property: prop(property), ...body, next: "Call again with confirm: true. A standard property allows 50 event-scoped custom dimensions." };
  const created = await gapi<unknown>("POST", `${ADMIN}/${prop(property)}/customDimensions`, body);
  return { dryRun: false, created };
}
