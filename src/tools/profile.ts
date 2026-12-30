import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { scanProject } from "../domains/events/project.js";
import { profileSite } from "../domains/audit/profile.js";
import { run, READ, projectDir } from "./shared.js";

export function registerProfileTools(server: McpServer) {
  // ---------- Perfil do site e do projeto ----------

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
}
