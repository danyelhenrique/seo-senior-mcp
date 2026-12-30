import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getGuides, listGuides, searchGuides } from "../domains/guidance/service.js";
import { guidanceForFindings } from "../domains/guidance/seo-map.js";
import { run } from "./shared.js";

export function registerGuidanceTools(server: McpServer) {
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
}
