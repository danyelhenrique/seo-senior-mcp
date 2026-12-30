import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { authStatus } from "../core/auth.js";
import { run, READ } from "./shared.js";

export function registerSetupTools(server: McpServer) {
  // ---------- Setup ----------
  server.registerTool(
    "seo_auth_status",
    { title: "Google access status", description: "Shows whether Google access is configured (OAuth or service account) and how to set it up.", annotations: READ },
    () => run(async () => authStatus()),
  );
}
