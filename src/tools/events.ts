import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as ga4 from "../domains/google/ga4.js";
import * as gtm from "../domains/google/gtm.js";
import { eventsAudit } from "../domains/events/audit.js";
import { destinationsFromTrackers, eventsPlan, projectEventNames, syncSpec } from "../domains/events/plan.js";
import { scanProject } from "../domains/events/project.js";
import { DESTINATIONS, scaffoldEvents } from "../domains/events/scaffold.js";
import { run, WRITE, confirm, siteTypes, projectDir } from "./shared.js";

export function registerEventsTools(server: McpServer) {
  // ---------- Eventos no código ----------
  server.registerTool(
    "events_plan",
    {
      title: "Plan analytics events",
      description:
        "Event plan for the site type(s), based on GA4 recommended events: parameters (required ones marked), key events, Meta/TikTok standard equivalents and custom dimensions. With projectDir, also suggests destinations from the trackers already in the code. Use seo_site_profile first to find the type.",
      inputSchema: { siteTypes, projectDir: projectDir.optional() },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ siteTypes, projectDir }) => run(async () => eventsPlan(siteTypes, projectDir)),
  );
  server.registerTool(
    "events_scaffold",
    {
      title: "Create the analytics folder in the project",
      description:
        "Writes a standard, framework-aware analytics folder into the user's repo: typed event catalog (events), track() that sends each event to GTM dataLayer / GA4 / Meta / TikTok / Microsoft UET / Clarity, fires its own 'analytics:track' DOM event and logs a collapsible 📊 console table while debugging, an SSR-safe page-view/data-track autotracker, and the adapter for the framework (Next.js, Nuxt, SvelteKit, Astro, Remix, React, Vue, Angular, WordPress, Shopify, vanilla JS…). Dry run unless confirm=true; existing config/events files are kept unless overwrite=true.",
      inputSchema: {
        projectDir,
        siteTypes,
        events: z.array(z.string()).optional().describe("Extra catalog events to include (see events_plan.otherCatalogEvents)."),
        only: z.boolean().default(false).describe("Use only `events`, not the site type defaults."),
        destinations: z.array(z.enum(DESTINATIONS)).optional().describe("Defaults to what the project already uses (GTM if nothing)."),
        currency: z.string().length(3).default("USD").describe("ISO 4217, e.g. BRL, USD, EUR."),
        folder: z.string().optional().describe("Override the folder (relative to the project)."),
        overwrite: z.boolean().default(false),
        confirm,
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    (a) =>
      run(async () => {
        const destinations = a.destinations?.length ? a.destinations : destinationsFromTrackers(scanProject(a.projectDir).trackers.map((t) => t.name));
        return scaffoldEvents({ ...a, destinations });
      }),
  );
  server.registerTool(
    "events_audit",
    {
      title: "Audit events in the code",
      description:
        "Searches the repository: which planned events are already fired (file:line), which are missing with the most likely files to fire them from, events fired but not in the catalog, and raw dataLayer/gtag/fbq/ttq/uetq calls that should go through track().",
      inputSchema: { projectDir, folder: z.string().optional() },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ projectDir, folder }) => run(async () => eventsAudit(projectDir, folder)),
  );
  server.registerTool(
    "gtm_sync_events",
    {
      title: "Create GTM tags for the code's events",
      description:
        "Creates in a GTM workspace what the analytics code pushes to the dataLayer: Data Layer Variables for each parameter, a Custom Event trigger and a GA4 event tag per event, and one GA4 ecommerce tag ({{Event}} + Send Ecommerce data) for all ecommerce events. Pass event names or projectDir to read them from the generated events file. Dry run unless confirm=true; live only after gtm_publish.",
      inputSchema: {
        workspacePath: z.string(),
        measurementId: z.string().regex(/^G-[A-Z0-9]+$/),
        events: z.array(z.string()).optional(),
        projectDir: projectDir.optional(),
        confirm,
      },
      annotations: WRITE,
    },
    (a) =>
      run(async () => {
        const names = a.events?.length ? a.events : a.projectDir ? projectEventNames(a.projectDir) : [];
        if (!names.length) throw new Error("Pass events or projectDir.");
        return gtm.syncEvents(a.workspacePath, a.measurementId, syncSpec(names), a.confirm);
      }),
  );
  server.registerTool(
    "ga4_create_custom_dimension",
    {
      title: "Create GA4 custom dimension",
      description: "Registers an event parameter (e.g. form_id, method, plan) as an event-scoped custom dimension so it shows in GA4 reports. Dry run unless confirm=true.",
      inputSchema: { property: z.string(), parameterName: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/), displayName: z.string().max(82), confirm },
      annotations: WRITE,
    },
    (a) => run(() => ga4.createCustomDimension(a.property, a.parameterName, a.displayName, a.confirm)),
  );
}
