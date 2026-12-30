import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerSetupTools } from "./tools/setup.js";
import { registerAuditTools } from "./tools/audit.js";
import { registerSearchConsoleTools } from "./tools/search-console.js";
import { registerTagManagerTools } from "./tools/tag-manager.js";
import { registerAnalyticsTools } from "./tools/analytics.js";
import { registerIndexingTools } from "./tools/indexing.js";
import { registerContentTools } from "./tools/content.js";
import { registerAiSearchTools } from "./tools/ai-search.js";
import { registerMonitorTools } from "./tools/monitor.js";
import { registerProfileTools } from "./tools/profile.js";
import { registerEventsTools } from "./tools/events.js";
import { registerGuidanceTools } from "./tools/guidance.js";
import { registerSeniorSeoPrompt } from "./prompts/senior-seo.js";

/**
 * Layers: core/ (config, Google auth and HTTP), domains/ (the SEO logic, unaware of MCP, also used by the CLI),
 * tools/ (MCP tool groups: validate input with zod and call a domain), prompts/ (workflows).
 */
const VERSION = "0.1.0";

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

  registerSetupTools(server);
  registerAuditTools(server);
  registerSearchConsoleTools(server);
  registerTagManagerTools(server);
  registerAnalyticsTools(server);
  registerIndexingTools(server);
  registerContentTools(server);
  registerAiSearchTools(server);
  registerMonitorTools(server);
  registerProfileTools(server);
  registerEventsTools(server);
  registerGuidanceTools(server);
  registerSeniorSeoPrompt(server);

  return server;
}
