import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { aiReadiness } from "../domains/audit/geo.js";
import { run, READ } from "./shared.js";

export function registerAiSearchTools(server: McpServer) {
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
}
