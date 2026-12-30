import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { auditPage, auditSite, readRobots } from "./audit.js";
import { AuthError, authStatus } from "./auth.js";
import * as ga4 from "./ga4.js";
import * as gsc from "./gsc.js";
import * as gtm from "./gtm.js";
import { pagespeed } from "./pagespeed.js";
import { inspectPage } from "./audit.js";
import { keywordIdeas, linkAnalysis, optimizePage } from "./content.js";
import { aiReadiness } from "./geo.js";
import * as idx from "./indexing.js";
import { ciCheck, compareSnapshots, cruxHistory, takeSnapshot } from "./monitor.js";
import { eventsAudit } from "./events/audit.js";
import { SITE_TYPES } from "./events/catalog.js";
import { destinationsFromTrackers, eventsPlan, projectEventNames, syncSpec } from "./events/plan.js";
import { scanProject } from "./events/project.js";
import { DESTINATIONS, scaffoldEvents } from "./events/scaffold.js";
import { profileSite } from "./profile.js";
import { SENIOR_SEO_PLAYBOOK } from "./playbook.js";
import { getGuides, listGuides, searchGuides } from "./guidance/service.js";
import { guidanceForFindings } from "./guidance/seo-map.js";

const VERSION = "0.1.0";

type Result = { content: { type: "text"; text: string }[]; isError?: boolean };

/** Runs a tool and returns JSON text; errors come back as a readable message (isError). */
async function run(fn: () => Promise<unknown>): Promise<Result> {
  try {
    const out = await fn();
    return { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] };
  } catch (e) {
    const msg = e instanceof AuthError ? e.message : `Error: ${(e as Error).message}`;
    return { content: [{ type: "text", text: msg }], isError: true };
  }
}

const READ = { readOnlyHint: true, openWorldHint: true } as const;
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: true } as const;
const confirm = z
  .boolean()
  .default(false)
  .describe("false (default) = dry run: returns what would change. true = apply. Only set true after the user approved the dry-run plan.");
const siteUrl = z
  .string()
  .describe('Search Console property exactly as listed by gsc_list_sites, e.g. "sc-domain:example.com" or "https://example.com/".');
const dateRange = {
  days: z.number().int().min(1).max(480).default(28).describe("Last N days (ending 3 days ago, as Search Console data lags)."),
  startDate: z.string().optional().describe("YYYY-MM-DD; overrides days."),
  endDate: z.string().optional().describe("YYYY-MM-DD; overrides days."),
};
const pickRange = (a: { days: number; startDate?: string; endDate?: string }) =>
  a.startDate && a.endDate ? { startDate: a.startDate, endDate: a.endDate } : gsc.range(a.days);

export function createServer() {
  const server = new McpServer(
    { name: "seo-senior-mcp", version: VERSION },
    {
      instructions:
        "Senior SEO toolkit for any website. Start with the `senior_seo` prompt or seo_audit_site + gsc_opportunities. " +
        "Site audits and PageSpeed need no login; Search Console, Tag Manager and GA4 tools need Google access (see seo_auth_status). " +
        "Every tool that changes a Google service is a dry run unless confirm=true: show the plan to the user and get approval first. " +
        "Code changes (meta tags, structured data, sitemaps, GTM snippet) are made by you in the user's project, using these findings. " +
        "Before fixing performance, accessibility or other front-end findings in code, get the matching guides with web_guidance_for_findings and web_guidance_get.",
    },
  );

  // ---------- Setup ----------
  server.registerTool(
    "seo_auth_status",
    { title: "Google access status", description: "Shows whether Google access is configured (OAuth or service account) and how to set it up.", annotations: READ },
    () => run(async () => authStatus()),
  );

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

  // ---------- GA4 ----------
  server.registerTool(
    "ga4_list_properties",
    { title: "GA4 properties", description: "GA4 accounts and properties this Google account can access.", annotations: READ },
    () => run(() => ga4.listProperties()),
  );
  server.registerTool(
    "ga4_data_streams",
    { title: "GA4 web streams", description: "Data streams of a property, with the G-XXXX measurement ID.", inputSchema: { property: z.string() }, annotations: READ },
    ({ property }) => run(() => ga4.dataStreams(property)),
  );
  server.registerTool(
    "ga4_report",
    {
      title: "GA4 report",
      description: "Runs a GA4 Data API report (any dimensions/metrics).",
      inputSchema: {
        property: z.string().describe('"properties/123" or "123"'),
        dimensions: z.array(z.string()).default(["pagePath"]),
        metrics: z.array(z.string()).default(["sessions"]),
        ...dateRange,
        limit: z.number().int().min(1).max(10000).default(100),
        orderByMetric: z.string().optional(),
      },
      annotations: READ,
    },
    (a) => run(() => ga4.runReport(a.property, { ...pickRange(a), dimensions: a.dimensions, metrics: a.metrics, limit: a.limit, orderByMetric: a.orderByMetric })),
  );
  server.registerTool(
    "ga4_organic_landing_pages",
    {
      title: "Organic landing pages",
      description: "Landing pages from Organic Search with sessions, engagement rate, average duration and key events: which rankings actually bring value.",
      inputSchema: { property: z.string(), ...dateRange, limit: z.number().int().min(1).max(1000).default(50) },
      annotations: READ,
    },
    (a) => run(() => {
      const r = pickRange(a);
      return ga4.organicLandingPages(a.property, r.startDate, r.endDate, a.limit);
    }),
  );
  server.registerTool(
    "ga4_create_key_event",
    {
      title: "Create GA4 key event",
      description: "Marks an event as a key event (conversion). Dry run unless confirm=true.",
      inputSchema: { property: z.string(), eventName: z.string(), confirm },
      annotations: WRITE,
    },
    ({ property, eventName, confirm }) => run(() => ga4.createKeyEvent(property, eventName, confirm)),
  );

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

  // ---------- Busca por IA ----------
  server.registerTool(
    "seo_ai_readiness",
    {
      title: "AI search readiness (GEO)",
      description:
        "Can ChatGPT, Claude, Perplexity, Gemini and Copilot read and cite the site? Checks robots.txt per AI crawler (search vs training), llms.txt, Markdown versions, and author, date, FAQ and structure signals on sample pages, with recommendations.",
      inputSchema: { siteUrl: z.string().url(), samplePages: z.number().int().min(1).max(20).default(5) },
      annotations: READ,
    },
    ({ siteUrl, samplePages }) => run(() => aiReadiness(siteUrl, samplePages)),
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

  // ---------- Perfil do site e do projeto ----------
  const siteTypes = z.array(z.enum(SITE_TYPES)).min(1);
  const projectDir = z.string().describe("Absolute path of the site's repository on this machine.");

  server.registerTool(
    "seo_site_profile",
    {
      title: "Site profile",
      description:
        "Start here for any site. Detects the site type (ecommerce, marketplace, blog, saas, landing_page, portfolio, local_business, services, institutional, docs; a site can be several), the platform/framework, whether pages are server-rendered or client-rendered, which tags are installed (GTM, GA4, Meta, TikTok, UET, Clarity, CMP), the structured data expected for the type, a type-specific SEO checklist and the events to measure.",
      inputSchema: { siteUrl: z.string().url(), samplePages: z.number().int().min(1).max(20).default(6) },
      annotations: READ,
    },
    ({ siteUrl, samplePages }) => run(() => profileSite(siteUrl, samplePages)),
  );
  server.registerTool(
    "project_scan",
    {
      title: "Scan the site's repository",
      description:
        "Reads the project folder: framework (Next.js App/Pages, Nuxt, SvelteKit, Astro, Remix, React Router, TanStack Start, Gatsby, Angular, Qwik, SolidStart, Vue/React/Svelte SPA, WordPress, Shopify theme, Laravel, Django, Rails, Hugo, Jekyll, static HTML), rendering (SSR/SSG/SPA), TypeScript or JavaScript, where the analytics folder goes and which trackers the code already uses.",
      inputSchema: { projectDir },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ projectDir }) => run(async () => scanProject(projectDir)),
  );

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

  // ---------- Web guidance (Modern Web Guidance, bundled and offline) ----------
  const guideProject = z.string().optional().describe("Site repository path; its .mwgrc sets the browser-support target and experimental opt-ins.");
  server.registerTool(
    "web_guidance_for_findings",
    {
      title: "Web guides for SEO findings",
      description:
        "Turns performance and page findings into the matching modern web-platform guides (Chrome's Modern Web Guidance, bundled, offline). " +
        "Pass Lighthouse ids from seo_pagespeed (opportunities, failedSeoAudits), Core Web Vitals rated slow or average (LCP, INP, CLS, TTFB) or seo_audit_page issue codes. " +
        "Use it before writing the code fix, then read the guides with web_guidance_get.",
      inputSchema: { findings: z.array(z.string()).min(1).max(40), projectDir: guideProject },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ findings, projectDir }) => run(() => guidanceForFindings(findings, projectDir)),
  );
  server.registerTool(
    "web_guidance_search",
    {
      title: "Search web guides",
      description:
        "Searches Chrome's Modern Web Guidance (200+ vetted guides: CSS, HTML, performance, accessibility, forms, security, UI patterns) with a 2-5 word task, " +
        'e.g. "lazy load images", "light dismiss dialog", "break up long tasks". No framework or app names. Returns ids and descriptions.',
      inputSchema: { query: z.string().min(2).max(120), limit: z.number().int().min(1).max(10).default(5), projectDir: guideProject },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ query, limit, projectDir }) => run(() => searchGuides(query, limit, projectDir)),
  );
  server.registerTool(
    "web_guidance_get",
    {
      title: "Read web guides",
      description:
        "Full guide(s) in Markdown: the modern way to implement it, browser support (Baseline) and the fallbacks to keep. Apply them when changing the site's code. " +
        "Guides that rely on origin trials or still-changing features are withheld unless the project's .mwgrc opts in.",
      inputSchema: { ids: z.array(z.string()).min(1).max(5), projectDir: guideProject },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ ids, projectDir }) => run(() => getGuides(ids, projectDir)),
  );
  server.registerTool(
    "web_guidance_list",
    {
      title: "List web guides",
      description: "Guide categories, or the guides of one category, with the bundled Modern Web Guidance version.",
      inputSchema: { category: z.string().optional() },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ category }) => run(async () => listGuides(category)),
  );

  // ---------- Prompt: o jeito de trabalhar de um SEO sênior ----------
  server.registerPrompt(
    "senior_seo",
    {
      title: "Senior SEO review",
      description: "Runs a full senior-SEO review of a site and turns findings into prioritized code and Google-service changes.",
      argsSchema: {
        site: z.string().describe("Site URL"),
        goal: z.string().optional().describe("Business goal, e.g. 'grow organic signups in English-speaking countries'"),
      },
    },
    ({ site, goal }) => ({
      messages: [{ role: "user", content: { type: "text", text: SENIOR_SEO_PLAYBOOK(site, goal) } }],
    }),
  );

  return server;
}
