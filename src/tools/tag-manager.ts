import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as gtm from "../domains/google/gtm.js";
import { run, READ, WRITE, confirm } from "./shared.js";

export function registerTagManagerTools(server: McpServer) {
  // ---------- Tag Manager ----------
  server.registerTool(
    "gtm_list_containers",
    { title: "GTM containers", description: "Tag Manager accounts and containers this Google account can access (with GTM-XXXX ids and API paths).", annotations: READ },
    () => run(() => gtm.listContainers()),
  );
  server.registerTool(
    "gtm_workspace",
    {
      title: "GTM workspace overview",
      description: "Tags, triggers and variables in a container workspace (default workspace if none given), plus the live version.",
      inputSchema: { containerPath: z.string().describe('e.g. "accounts/123/containers/456"'), workspacePath: z.string().optional() },
      annotations: READ,
    },
    ({ containerPath, workspacePath }) => run(() => gtm.workspaceOverview(containerPath, workspacePath)),
  );
  server.registerTool(
    "gtm_install_snippet",
    {
      title: "GTM install code",
      description: "The GTM snippets for <head> and <body>, with notes, so you can add them to the user's project code.",
      inputSchema: { publicId: z.string().describe("GTM-XXXXXXX") },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ publicId }) => run(async () => gtm.installSnippet(publicId)),
  );
  server.registerTool(
    "gtm_add_google_tag",
    {
      title: "Add GA4 Google tag",
      description: "Creates (or updates) a Google tag for a GA4 measurement ID firing on All Pages, in a workspace. Dry run unless confirm=true; goes live only after gtm_publish.",
      inputSchema: { workspacePath: z.string(), measurementId: z.string().regex(/^G-[A-Z0-9]+$/), confirm },
      annotations: WRITE,
    },
    ({ workspacePath, measurementId, confirm }) => run(() => gtm.upsert("tags", workspacePath, gtm.googleTagBody(measurementId), confirm)),
  );
  server.registerTool(
    "gtm_add_ga4_event",
    {
      title: "Add GA4 event tag",
      description: "Creates (or updates) a GA4 event tag fired by an existing trigger (create triggers with gtm_upsert). Dry run unless confirm=true.",
      inputSchema: {
        workspacePath: z.string(),
        measurementId: z.string().regex(/^G-[A-Z0-9]+$/),
        eventName: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/),
        triggerId: z.string(),
        params: z.record(z.string(), z.string()).default({}),
        confirm,
      },
      annotations: WRITE,
    },
    (a) => run(() => gtm.upsert("tags", a.workspacePath, gtm.ga4EventBody(a.measurementId, a.eventName, a.triggerId, a.params), a.confirm)),
  );
  server.registerTool(
    "gtm_upsert",
    {
      title: "Create/update GTM item",
      description:
        "Creates or updates (matched by name) any tag, trigger or variable using the raw Tag Manager API v2 resource body. Dry run unless confirm=true; goes live only after gtm_publish.",
      inputSchema: {
        kind: z.enum(["tags", "triggers", "variables"]),
        workspacePath: z.string(),
        body: z.record(z.string(), z.unknown()).describe("Tag Manager API v2 resource (must include name and type)."),
        confirm,
      },
      annotations: WRITE,
    },
    ({ kind, workspacePath, body, confirm }) => run(() => gtm.upsert(kind, workspacePath, body, confirm)),
  );
  server.registerTool(
    "gtm_publish",
    {
      title: "Publish GTM workspace",
      description: "Creates a container version from the workspace and publishes it live. Dry run (lists pending changes) unless confirm=true.",
      inputSchema: { workspacePath: z.string(), name: z.string(), notes: z.string().default(""), confirm },
      annotations: { ...WRITE, destructiveHint: true },
    },
    ({ workspacePath, name, notes, confirm }) => run(() => gtm.publish(workspacePath, name, notes, confirm)),
  );

  // ---------- Medição pronta no GTM ----------
  server.registerTool(
    "gtm_recipe",
    {
      title: "GTM tracking recipe",
      description:
        "Ready-made tracking: scroll_depth, outbound_clicks, file_downloads, form_submit or click_text (clicks on a button or link with a given text, e.g. 'Subscribe'). Enables built-in variables, creates the trigger and the GA4 event tag. Dry run unless confirm=true; live only after gtm_publish.",
      inputSchema: {
        workspacePath: z.string(),
        measurementId: z.string().regex(/^G-[A-Z0-9]+$/),
        recipe: z.enum(["scroll_depth", "outbound_clicks", "file_downloads", "form_submit", "click_text"]),
        text: z.string().optional().describe("For click_text: the visible text to match."),
        eventName: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/).optional(),
        confirm,
      },
      annotations: WRITE,
    },
    (a) => run(() => gtm.applyRecipe(a.workspacePath, a.measurementId, a.recipe, { text: a.text, eventName: a.eventName }, a.confirm)),
  );
  server.registerTool(
    "gtm_consent_mode",
    {
      title: "Consent Mode v2",
      description:
        "Adds a Consent Mode v2 default tag on Consent Initialization (denied by default, optionally only in given regions) and returns the code the site's cookie banner must call. Dry run unless confirm=true; live only after gtm_publish.",
      inputSchema: {
        workspacePath: z.string(),
        regions: z.array(z.string().regex(/^[A-Z]{2}(-[A-Z0-9]{1,3})?$/, "ISO 3166 code like BR or US-CA")).optional().describe("ISO 3166-1/2 codes where consent is denied by default (e.g. EEA + UK). Empty = everywhere."),
        defaultGranted: z.boolean().default(false),
        confirm,
      },
      annotations: WRITE,
    },
    (a) => run(() => gtm.consentMode(a.workspacePath, { regions: a.regions, defaultGranted: a.defaultGranted }, a.confirm)),
  );
}
