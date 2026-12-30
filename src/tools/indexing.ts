import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as idx from "../domains/google/indexing.js";
import { run, READ, WRITE, confirm, siteUrl } from "./shared.js";

export function registerIndexingTools(server: McpServer) {
  // ---------- Indexação ----------
  server.registerTool(
    "gsc_index_coverage",
    {
      title: "Index coverage",
      description:
        "Inspects sitemap URLs (or a given list) in bulk with the URL Inspection API and groups them by coverage state: what is indexed, what is not and why, and where Google chose a different canonical. Quota: 2,000 inspections/day per property.",
      inputSchema: {
        siteUrl,
        sitemap: z.string().url().optional().describe("Sitemap to read URLs from; defaults to the site's sitemap."),
        urls: z.array(z.string().url()).optional(),
        limit: z.number().int().min(1).max(500).default(50),
      },
      annotations: READ,
    },
    (a) => run(() => idx.indexCoverage(a.siteUrl, { sitemap: a.sitemap, urls: a.urls, limit: a.limit })),
  );
  server.registerTool(
    "indexnow_setup",
    {
      title: "IndexNow setup",
      description:
        "Generates an IndexNow key and the key file the site must serve (Bing, Yandex, Seznam, Naver and others; Bing also feeds Copilot and ChatGPT search). Add the file to the project, deploy, then use indexnow_submit.",
      inputSchema: { siteUrl: z.string().url() },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ siteUrl }) => run(async () => idx.indexNowSetup(siteUrl)),
  );
  server.registerTool(
    "indexnow_submit",
    {
      title: "Notify IndexNow",
      description: "Notifies IndexNow engines about new or changed URLs (one host). Checks the key file first. Dry run unless confirm=true.",
      inputSchema: { urls: z.array(z.string().url()).min(1).max(10000), key: z.string().optional().describe("Defaults to INDEXNOW_KEY."), confirm },
      annotations: WRITE,
    },
    ({ urls, key, confirm }) => run(() => idx.indexNowSubmit(urls, key, confirm)),
  );
  server.registerTool(
    "bing_sites",
    { title: "Bing Webmaster sites", description: "Sites in Bing Webmaster Tools (needs BING_WEBMASTER_API_KEY).", annotations: READ },
    () => run(() => idx.bingSites()),
  );
  server.registerTool(
    "bing_query_stats",
    {
      title: "Bing search queries",
      description: "Queries that bring Bing impressions and clicks, with average position (needs BING_WEBMASTER_API_KEY).",
      inputSchema: { siteUrl: z.string().url() },
      annotations: READ,
    },
    ({ siteUrl }) => run(() => idx.bingQueryStats(siteUrl)),
  );
  server.registerTool(
    "bing_submit_urls",
    {
      title: "Submit URLs to Bing",
      description: "Submits URLs to Bing Webmaster Tools and shows the daily quota. Dry run unless confirm=true.",
      inputSchema: { siteUrl: z.string().url(), urls: z.array(z.string().url()).min(1).max(500), confirm },
      annotations: WRITE,
    },
    ({ siteUrl, urls, confirm }) => run(() => idx.bingSubmitUrls(siteUrl, urls, confirm)),
  );
}
