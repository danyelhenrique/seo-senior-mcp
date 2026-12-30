import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { SENIOR_SEO_PLAYBOOK } from "./playbook.js";

/** The senior_seo prompt: the whole review workflow, as a prompt any MCP client can run. */
export function registerSeniorSeoPrompt(server: McpServer) {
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
}
