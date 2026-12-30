/**
 * Plano de eventos: o que medir para o tipo de site, com parâmetros, eventos-chave, equivalentes nos pixels
 * e os destinos sugeridos a partir do que o projeto já tem instalado.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { EVENTS, GUIDES, eventsFor, type SiteType } from "./catalog.js";
import { scanProject } from "./project.js";
import type { DestinationName } from "./scaffold.js";
import { CORE } from "./templates.gen.js";

/** Lê os mapas META/TIKTOK do template (fonte única com o código gerado). */
function mapFromTemplate(name: string): Record<string, string> {
  const m = CORE.destinations.ts.match(new RegExp(`const ${name}: Record<string, string> = \\{([\\s\\S]*?)\\};`));
  return Object.fromEntries([...(m?.[1] ?? "").matchAll(/(\w+): "(\w+)"/g)].map((x) => [x[1], x[2]]));
}

export function destinationsFromTrackers(trackers: string[]): DestinationName[] {
  const d: DestinationName[] = [];
  if (trackers.includes("Google Tag Manager")) d.push("gtm");
  else if (trackers.some((t) => t.startsWith("GA4"))) d.push("ga4");
  if (trackers.includes("Meta Pixel")) d.push("meta");
  if (trackers.includes("TikTok Pixel")) d.push("tiktok");
  if (trackers.includes("Microsoft UET")) d.push("microsoft");
  if (trackers.includes("Microsoft Clarity")) d.push("clarity");
  return d.length ? d : ["gtm"];
}

export function eventsPlan(siteTypes: SiteType[], projectDir?: string) {
  const meta = mapFromTemplate("META");
  const tiktok = mapFromTemplate("TIKTOK");
  const project = projectDir ? scanProject(projectDir) : null;
  const events = eventsFor(siteTypes);
  return {
    siteTypes: siteTypes.map((t) => ({ type: t, label: GUIDES[t].label })),
    project: project && {
      framework: project.label,
      rendering: project.rendering,
      analyticsDir: project.analyticsDir,
      trackersInCode: project.trackers,
    },
    suggestedDestinations: project ? destinationsFromTrackers(project.trackers.map((t) => t.name)) : ["gtm"],
    events: events.map((e) => ({
      name: e.name,
      source: e.source === "ga4" ? "GA4 recommended" : "custom",
      keyEvent: !!e.keyEvent,
      ecommerce: !!e.ecommerce,
      description: e.description,
      when: e.when,
      params: Object.fromEntries(Object.entries(e.params).map(([k, p]) => [k, `${p.type}${p.required ? " (required)" : ""}`])),
      meta: meta[e.name] ?? null,
      tiktok: tiktok[e.name] ?? null,
      customDimensions: e.customDimensions ?? [],
    })),
    otherCatalogEvents: Object.keys(EVENTS).filter((n) => !events.some((e) => e.name === n)),
    notes: [
      "page_view, scroll, outbound clicks, site search, video and file downloads come from GA4 Enhanced Measurement: no code needed.",
      "Fire conversions after the server confirms them; for refunds and CRM stages (qualify_lead, close_convert_lead) prefer the GA4 Measurement Protocol from the backend.",
      "Meta/TikTok receive the same event_id as GA4, so a future server-side Conversions API can deduplicate.",
    ],
  };
}

/** Nomes do catálogo gerado no projeto (events.ts/js). */
export function projectEventNames(projectDir: string): string[] {
  const p = scanProject(projectDir);
  const dir = p.existingAnalyticsDir ?? p.analyticsDir;
  const file = ["ts", "js"].map((e) => join(p.dir, dir, `${p.framework === "shopify" ? "analytics-" : ""}events.${e}`)).find(existsSync);
  if (!file) throw new Error(`No events file in ${dir}. Run events_scaffold first or pass the event names.`);
  const body = readFileSync(file, "utf8");
  return [...body.slice(body.indexOf("EVENT_DOCS")).matchAll(/^\s{2}(\w+): \{ description/gm)].map((m) => m[1]);
}

/** Parâmetros que o GTM precisa ler do dataLayer para cada evento (ecommerce vai inteiro pelo objeto ecommerce). */
export function syncSpec(names: string[]) {
  return names.map((n) => {
    const def = Object.hasOwn(EVENTS, n) ? EVENTS[n] : undefined;
    return { name: n, ecommerce: !!def?.ecommerce, params: def && !def.ecommerce ? Object.keys(def.params) : [] };
  });
}
