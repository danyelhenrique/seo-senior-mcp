import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as gsc from "../domains/google/gsc.js";
import { run, READ, WRITE, confirm, siteUrl, dateRange, pickRange } from "./shared.js";

export function registerSearchConsoleTools(server: McpServer) {
  // ---------- Search Console ----------
  server.registerTool(
    "gsc_list_sites",
    { title: "Search Console properties", description: "Properties this Google account can access, with permission level.", annotations: READ },
    () => run(() => gsc.listSites()),
  );
  server.registerTool(
    "gsc_query",
    {
      title: "Search Console performance",
      description: "Raw Search Analytics query: clicks, impressions, CTR and position by query/page/country/device/date/searchAppearance, with optional filters.",
      inputSchema: {
        siteUrl,
        ...dateRange,
        dimensions: z.array(z.enum(["query", "page", "country", "device", "date", "searchAppearance"])).default(["query"]),
        type: z.enum(["web", "image", "video", "news", "discover", "googleNews"]).default("web"),
        pageContains: z.string().optional(),
        queryContains: z.string().optional(),
        country: z.string().optional().describe("ISO 3166-1 alpha-3, e.g. bra, usa."),
        rowLimit: z.number().int().min(1).max(25000).default(250),
      },
      annotations: READ,
    },
    (a) =>
      run(() => {
        const filters = [
          a.pageContains && { dimension: "page", operator: "contains", expression: a.pageContains },
          a.queryContains && { dimension: "query", operator: "contains", expression: a.queryContains },
          a.country && { dimension: "country", operator: "equals", expression: a.country },
        ].filter(Boolean);
        return gsc.searchAnalytics(a.siteUrl, {
          ...pickRange(a),
          dimensions: a.dimensions,
          type: a.type,
          rowLimit: a.rowLimit,
          dimensionFilterGroups: filters.length ? [{ filters }] : undefined,
        });
      }),
  );
  server.registerTool(
    "gsc_opportunities",
    {
      title: "SEO opportunities",
      description:
        "Senior-SEO analysis of Search Console: striking-distance queries (positions 4-20), low CTR for the position (rewrite title/description), keyword cannibalization and pages losing clicks versus the previous period.",
      inputSchema: { siteUrl, days: z.number().int().min(7).max(240).default(28), minImpressions: z.number().int().min(1).default(50) },
      annotations: READ,
    },
    ({ siteUrl, days, minImpressions }) => run(() => gsc.opportunities(siteUrl, days, minImpressions)),
  );
  server.registerTool(
    "gsc_inspect_url",
    {
      title: "URL inspection",
      description: "Google's view of a URL: index status, coverage, canonical chosen by Google vs declared, last crawl, mobile usability and rich results.",
      inputSchema: { siteUrl, url: z.string().url(), languageCode: z.string().default("en-US") },
      annotations: READ,
    },
    ({ siteUrl, url, languageCode }) => run(() => gsc.inspectUrl(siteUrl, url, languageCode)),
  );
  server.registerTool(
    "gsc_sitemaps",
    { title: "Submitted sitemaps", description: "Sitemaps submitted to Search Console, with errors, warnings and indexed counts.", inputSchema: { siteUrl }, annotations: READ },
    ({ siteUrl }) => run(() => gsc.listSitemaps(siteUrl)),
  );
  server.registerTool(
    "gsc_submit_sitemap",
    {
      title: "Submit a sitemap",
      description: "Submits (or resubmits) a sitemap to Search Console. Dry run unless confirm=true.",
      inputSchema: { siteUrl, sitemapUrl: z.string().url(), confirm },
      annotations: WRITE,
    },
    ({ siteUrl, sitemapUrl, confirm }) =>
      run(async () => {
        if (!confirm) return { dryRun: true, action: "submit sitemap", siteUrl, sitemapUrl, next: "Call again with confirm: true." };
        await gsc.submitSitemap(siteUrl, sitemapUrl);
        return { dryRun: false, submitted: sitemapUrl };
      }),
  );
}
