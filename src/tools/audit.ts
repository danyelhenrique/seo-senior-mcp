import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { auditPage, auditSite, readRobots } from "../domains/audit/audit.js";
import { pagespeed } from "../domains/audit/pagespeed.js";
import { run, READ } from "./shared.js";

export function registerAuditTools(server: McpServer) {
  // ---------- Site audit (no login) ----------
  server.registerTool(
    "seo_audit_page",
    {
      title: "Audit a page",
      description:
        "Fetches one URL and checks on-page SEO: status, title, meta description, canonical, robots/noindex, hreflang, headings, Open Graph, Twitter card, JSON-LD, image alt/size, links and word count. Returns the extracted data and prioritized issues.",
      inputSchema: { url: z.string().url() },
      annotations: READ,
    },
    ({ url }) => run(() => auditPage(url)),
  );
  server.registerTool(
    "seo_audit_site",
    {
      title: "Audit a whole site",
      description:
        "Reads robots.txt and the sitemap, audits up to `limit` URLs and adds cross-page checks: duplicate titles/descriptions, non-indexable or redirecting URLs in the sitemap, non-reciprocal hreflang.",
      inputSchema: {
        siteUrl: z.string().url().describe("Any URL of the site (its origin is used)."),
        limit: z.number().int().min(1).max(1000).default(100),
        sitemap: z.string().url().optional().describe("Sitemap URL, if not declared in robots.txt."),
      },
      annotations: READ,
    },
    ({ siteUrl, limit, sitemap }) => run(() => auditSite(siteUrl, { limit, sitemap })),
  );
  server.registerTool(
    "seo_robots",
    { title: "Read robots.txt", description: "robots.txt content, declared sitemaps and whether it blocks the whole site.", inputSchema: { siteUrl: z.string().url() }, annotations: READ },
    ({ siteUrl }) => run(() => readRobots(new URL(siteUrl).origin)),
  );
  server.registerTool(
    "seo_pagespeed",
    {
      title: "PageSpeed / Core Web Vitals",
      description: "PageSpeed Insights: real-user Core Web Vitals (CrUX) for the page and origin, Lighthouse scores, the biggest performance opportunities and failed SEO audits.",
      inputSchema: { url: z.string().url(), strategy: z.enum(["mobile", "desktop"]).default("mobile") },
      annotations: READ,
    },
    ({ url, strategy }) => run(() => pagespeed(url, strategy)),
  );
}
