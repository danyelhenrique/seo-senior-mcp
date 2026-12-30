import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ciCheck, compareSnapshots, cruxHistory, takeSnapshot } from "../domains/monitor/monitor.js";
import { run, READ, siteUrl } from "./shared.js";

export function registerMonitorTools(server: McpServer) {
  // ---------- Acompanhamento ----------
  server.registerTool(
    "crux_history",
    {
      title: "Core Web Vitals history",
      description: "Up to 40 weeks of real-user p75 LCP, INP and CLS for a URL or origin (CrUX History API; needs CRUX_API_KEY or PAGESPEED_API_KEY).",
      inputSchema: {
        url: z.string().url().describe("Page URL, or the site root for the whole origin."),
        formFactor: z.enum(["PHONE", "DESKTOP", "ALL_FORM_FACTORS"]).default("PHONE"),
      },
      annotations: READ,
    },
    ({ url, formFactor }) => run(() => cruxHistory(url, formFactor)),
  );
  server.registerTool(
    "seo_snapshot",
    {
      title: "Save a site snapshot",
      description:
        "Saves the SEO state of the sitemap pages (title, description, canonical, robots, H1, structured data, issues) and, with gscSite, clicks and impressions per page, so later runs can be compared.",
      inputSchema: { siteUrl: z.string().url(), limit: z.number().int().min(1).max(1000).default(100), gscSite: siteUrl.optional() },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    ({ siteUrl, limit, gscSite }) => run(() => takeSnapshot(siteUrl, { limit, gscSite })),
  );
  server.registerTool(
    "seo_compare_snapshots",
    {
      title: "Compare snapshots",
      description: "Compares the two latest snapshots: changed titles, canonicals and robots, lost structured data, new and resolved issues, and pages with the biggest click drops.",
      inputSchema: { siteUrl: z.string().url() },
      annotations: READ,
    },
    ({ siteUrl }) => run(async () => compareSnapshots(siteUrl)),
  );
  server.registerTool(
    "seo_ci_check",
    {
      title: "SEO regression check",
      description:
        "Deploy gate: fails on HTTP errors, unexpected noindex, missing title or canonical, invalid JSON-LD or missing required properties and, with a baseline file, changed canonicals or removed hreflang or structured data. Same as the CLI command 'seo-senior-mcp check'.",
      inputSchema: { urls: z.array(z.string().url()).min(1).max(200), baselineFile: z.string().optional() },
      annotations: READ,
    },
    ({ urls, baselineFile }) => run(() => ciCheck(urls, { baselineFile })),
  );
}
