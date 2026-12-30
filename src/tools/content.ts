import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { inspectPage } from "../domains/audit/audit.js";
import { keywordIdeas, linkAnalysis, optimizePage } from "../domains/content/content.js";
import { run, READ, siteUrl } from "./shared.js";

export function registerContentTools(server: McpServer) {
  // ---------- Conteúdo ----------
  server.registerTool(
    "seo_optimize_page",
    {
      title: "Optimize a page with Search Console data",
      description:
        "Crosses the queries a page already gets impressions for with its title, description, H1, H2s and text. Shows which query terms are missing where, ranked by impressions, to guide rewriting the title/description and adding sections.",
      inputSchema: { siteUrl, pageUrl: z.string().url(), days: z.number().int().min(7).max(480).default(90) },
      annotations: READ,
    },
    ({ siteUrl, pageUrl, days }) => run(() => optimizePage(siteUrl, pageUrl, days)),
  );
  server.registerTool(
    "seo_keyword_ideas",
    {
      title: "Content ideas",
      description:
        "Expands a seed topic with Google Autocomplete (what people type) and question prefixes. With siteUrl, splits ideas into covered (the site already has impressions) and gaps (new posts or sections). No search volume: that needs Google Ads Keyword Planner.",
      inputSchema: {
        seed: z.string(),
        lang: z.string().default("en").describe("hl, e.g. en, pt-BR, es"),
        country: z.string().optional().describe("gl, e.g. us, br"),
        siteUrl: siteUrl.optional(),
        deep: z.boolean().default(false).describe("Also expand with a-z suffixes (26 more requests)."),
      },
      annotations: READ,
    },
    (a) => run(() => keywordIdeas(a.seed, { lang: a.lang, country: a.country, siteUrl: a.siteUrl, deep: a.deep })),
  );
  server.registerTool(
    "seo_link_analysis",
    {
      title: "Internal links and broken links",
      description:
        "Crawls the site from the home page and sitemap: orphan pages, pages more than 3 clicks deep, pages with few internal links, broken or redirecting internal links, broken external links (optional) and internal-link suggestions between pages on the same topic.",
      inputSchema: { siteUrl: z.string().url(), limit: z.number().int().min(1).max(1000).default(200), checkExternal: z.boolean().default(false) },
      annotations: READ,
    },
    ({ siteUrl, limit, checkExternal }) => run(() => linkAnalysis(siteUrl, { limit, checkExternal })),
  );
  server.registerTool(
    "seo_structured_data",
    {
      title: "Validate structured data",
      description:
        "Validates a page's JSON-LD against Google's required and recommended properties for each rich result type (Article, Breadcrumb, FAQ, Product, Person, Organization, Event, Video, Recipe and more).",
      inputSchema: { url: z.string().url() },
      annotations: READ,
    },
    ({ url }) =>
      run(async () => {
        const p = await inspectPage(url);
        if (p.audit.status >= 400) throw new Error(`${url} returned HTTP ${p.audit.status}; nothing to validate.`);
        return { url, ...p.audit.jsonLd, richResultsTest: `https://search.google.com/test/rich-results?url=${encodeURIComponent(url)}` };
      }),
  );
}
