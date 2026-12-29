import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/**
 * Configuration comes only from environment variables, so the server works with any site and
 * any MCP client. Nothing here is specific to one project.
 *
 * SEO_MCP_HOME                 where tokens are stored (default: ~/.seo-senior-mcp)
 * SEO_MCP_AUTH                 "oauth" (default) or "service-account"
 * SEO_MCP_OAUTH_CLIENT_ID      OAuth "Desktop app" client id (Google Cloud console)
 * SEO_MCP_OAUTH_CLIENT_SECRET  its secret
 * GOOGLE_APPLICATION_CREDENTIALS  service account JSON (when SEO_MCP_AUTH=service-account)
 * PAGESPEED_API_KEY            optional, raises the PageSpeed Insights quota
 * SEO_MCP_USER_AGENT           optional, user agent for the site crawler
 */
export const config = {
  home: process.env.SEO_MCP_HOME || join(homedir(), ".seo-senior-mcp"),
  auth: (process.env.SEO_MCP_AUTH === "service-account" ? "service-account" : "oauth") as "oauth" | "service-account",
  clientId: process.env.SEO_MCP_OAUTH_CLIENT_ID || "",
  clientSecret: process.env.SEO_MCP_OAUTH_CLIENT_SECRET || "",
  serviceAccountFile: process.env.GOOGLE_APPLICATION_CREDENTIALS || "",
  pagespeedKey: process.env.PAGESPEED_API_KEY || "",
  userAgent:
    process.env.SEO_MCP_USER_AGENT ||
    "Mozilla/5.0 (compatible; seo-senior-mcp/0.1; +https://www.npmjs.com/package/seo-senior-mcp)",
};

export const tokenFile = () => {
  mkdirSync(config.home, { recursive: true, mode: 0o700 });
  return join(config.home, "oauth-token.json");
};

/** Every Google scope the tools use. Read and write are both requested; writes still need confirm. */
export const SCOPES = [
  "https://www.googleapis.com/auth/webmasters",
  "https://www.googleapis.com/auth/tagmanager.readonly",
  "https://www.googleapis.com/auth/tagmanager.edit.containers",
  "https://www.googleapis.com/auth/tagmanager.edit.containerversions",
  "https://www.googleapis.com/auth/tagmanager.publish",
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/analytics.edit",
];
