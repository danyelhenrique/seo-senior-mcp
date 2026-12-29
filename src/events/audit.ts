/**
 * Varre o repositório: quais eventos do catálogo já são disparados, quais faltam (com arquivos candidatos
 * para disparar cada um) e chamadas soltas de dataLayer/gtag/fbq que deveriam passar por track().
 */
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { EVENTS } from "./catalog.js";
import { scanProject, walk } from "./project.js";

const RAW: [string, RegExp][] = [
  ["dataLayer.push", /dataLayer\.push\(\s*\{[^}]*event['"]?\s*:\s*['"]([\w-]+)/],
  ["gtag event", /gtag\(\s*['"]event['"]\s*,\s*['"]([\w-]+)/],
  ["fbq", /fbq\(\s*['"]track(?:Custom)?['"]\s*,\s*['"]([\w-]+)/],
  ["ttq.track", /ttq\.track\(\s*['"]([\w-]+)/],
  ["uetq event", /uetq\.push\(\s*['"]event['"]\s*,\s*['"]([\w-]+)/],
  ["clarity event", /clarity\(\s*['"]event['"]\s*,\s*['"]([\w-]+)/],
];
const CALL = /(?:\btrack|siteAnalytics\.track|trackCustom)\(\s*['"`]([\w-]+)['"`]|data-track=["']([\w-]+)["']/g;

function catalogNames(file: string): string[] {
  const body = readFileSync(file, "utf8");
  const docs = body.slice(body.indexOf("EVENT_DOCS"));
  return [...docs.matchAll(/^\s{2}(\w+): \{ description/gm)].map((m) => m[1]);
}

export function eventsAudit(projectDir: string, folder?: string) {
  const p = scanProject(projectDir);
  const dir = (folder ?? p.existingAnalyticsDir ?? p.analyticsDir).replace(/\\/g, "/");
  const catalogFile = ["ts", "js"].map((e) => join(p.dir, dir, `${p.framework === "shopify" ? "analytics-" : ""}events.${e}`)).find(existsSync);
  const planned = catalogFile ? catalogNames(catalogFile) : [];

  const used = new Map<string, string[]>();
  const raw: { kind: string; event: string; at: string; line: string }[] = [];
  const files = walk(p.dir).filter((f) => !relative(p.dir, f).replace(/\\/g, "/").startsWith(dir + "/"));
  const contents = new Map<string, string>();
  for (const f of files) {
    let body: string;
    try {
      body = readFileSync(f, "utf8");
    } catch {
      continue;
    }
    contents.set(f, body);
    const rel = relative(p.dir, f).replace(/\\/g, "/");
    const lines = body.split("\n");
    lines.forEach((line, i) => {
      for (const m of line.matchAll(CALL)) {
        const name = m[1] ?? m[2];
        used.set(name, [...(used.get(name) ?? []), `${rel}:${i + 1}`]);
      }
      for (const [kind, re] of RAW) {
        const m = line.match(re);
        if (m) raw.push({ kind, event: m[1], at: `${rel}:${i + 1}`, line: line.trim().slice(0, 160) });
      }
    });
  }

  // Para cada evento que falta, os arquivos que mais parecem o lugar certo
  const candidates = (name: string) => {
    const def = EVENTS[name];
    if (!def) return [];
    const re = new RegExp(def.hooks.source, def.hooks.flags.includes("g") ? def.hooks.flags : def.hooks.flags + "g");
    const scored: { at: string; hits: number; sample: string }[] = [];
    for (const [f, body] of contents) {
      const rel = relative(p.dir, f).replace(/\\/g, "/");
      const pathHit = def.hooks.test(rel) ? 3 : 0;
      const hits = (body.match(re) ?? []).length + pathHit;
      if (!hits) continue;
      const idx = body.search(def.hooks);
      const line = idx >= 0 ? body.slice(0, idx).split("\n").length : 1;
      scored.push({ at: `${rel}:${line}`, hits, sample: idx >= 0 ? body.split("\n")[line - 1].trim().slice(0, 120) : "" });
    }
    return scored.sort((a, b) => b.hits - a.hits).slice(0, 5);
  };

  const implemented = planned.filter((n) => used.has(n)).map((n) => ({ event: n, at: used.get(n)!.slice(0, 5) }));
  const missing = planned.filter((n) => !used.has(n)).map((n) => ({ event: n, fire: EVENTS[n]?.when ?? "", candidates: candidates(n) }));
  const notInCatalog = [...used.keys()].filter((n) => !planned.includes(n) && n !== "page_view").map((n) => ({ event: n, at: used.get(n)!.slice(0, 3) }));

  return {
    project: { framework: p.label, rendering: p.rendering, dir: p.dir },
    analyticsFolder: catalogFile ? dir : null,
    note: catalogFile ? undefined : `No analytics folder found at ${dir}. Run events_scaffold first.`,
    coverage: planned.length ? `${implemented.length}/${planned.length} planned events are fired somewhere` : undefined,
    implemented,
    missing,
    notInCatalog,
    rawCalls: raw.slice(0, 100),
    advice: [
      raw.length ? "Replace raw dataLayer/gtag/fbq calls with track() so every destination, the debug log and the analytics:track event stay in sync (and events are not sent twice)." : "",
      missing.length ? "For each missing event, add track() where the action is confirmed (after the API/cart/form succeeds), in a client-side handler or effect." : "",
      notInCatalog.length ? "Events fired but not in the catalog: add them to events.ts (typed) or rename to a GA4 recommended event." : "",
    ].filter(Boolean),
  };
}
