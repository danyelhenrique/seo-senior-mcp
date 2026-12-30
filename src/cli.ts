#!/usr/bin/env node
// Primeiro import: carrega o .env antes de config.ts ler as variáveis
import "./core/env.js";
import { spawn } from "node:child_process";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { sitemapUrls } from "./domains/audit/audit.js";
import { authStatus, login, logout } from "./core/auth.js";
import { ciCheck } from "./domains/monitor/monitor.js";
import { createServer } from "./server.js";

/** Abre a URL no navegador padrão (Windows, macOS ou Linux). */
function openBrowser(url: string) {
  const [cmd, args] =
    process.platform === "win32"
      ? ["cmd", ["/c", "start", '""', url.replace(/&/g, "^&")]]
      : process.platform === "darwin"
        ? ["open", [url]]
        : ["xdg-open", [url]];
  try {
    spawn(cmd, args as string[], { stdio: "ignore", detached: true }).unref();
  } catch {
    // A URL já foi impressa no terminal
  }
}

const HELP = `seo-senior-mcp — senior SEO MCP server

Usage:
  seo-senior-mcp                 start the MCP server (stdio)
  seo-senior-mcp auth login      sign in to Google in the browser (OAuth)
  seo-senior-mcp auth status     show Google access status
  seo-senior-mcp auth logout     delete the stored token
  seo-senior-mcp check <url…> [--sitemap <url>] [--limit <n>]
                 [--baseline <file>] [--write-baseline <file>] [--json]
                                 SEO regression check for CI; exits 1 on failures
`;

async function main() {
  const [cmd, sub] = process.argv.slice(2);
  if (cmd === "auth") {
    if (sub === "login") {
      await login(openBrowser);
      console.error("Signed in. The MCP server can now use Search Console, Tag Manager and GA4.");
    } else if (sub === "logout") {
      logout();
      console.error("Token removed.");
    } else console.log(JSON.stringify(authStatus(), null, 2));
    return;
  }
  if (cmd === "check") return check(process.argv.slice(3));
  if (cmd === "-h" || cmd === "--help" || cmd === "help") return void console.log(HELP);
  const server = createServer();
  await server.connect(new StdioServerTransport());
}

/** seo-senior-mcp check: para rodar no CI depois do deploy (sai com 1 se houver falha). */
async function check(args: string[]) {
  const urls: string[] = [];
  const opt: Record<string, string> = {};
  let json = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--json") json = true;
    else if (a.startsWith("--")) {
      const v = args[++i];
      if (!v) throw new Error(`${a} needs a value`);
      opt[a.slice(2)] = v;
    } else urls.push(a);
  }
  if (opt.sitemap) {
    const limit = Number(opt.limit ?? 50);
    const fromSitemap = await sitemapUrls(opt.sitemap, limit);
    // Sitemap fora do ar ou vazio não pode virar "tudo certo" checando só as URLs avulsas
    if (!fromSitemap.length) throw new Error(`No URLs read from ${opt.sitemap} (unreachable, invalid or empty).`);
    if (fromSitemap.length >= limit) console.warn(`! Sitemap has ${limit}+ URLs: only the first ${limit} are checked (raise --limit).`);
    urls.push(...fromSitemap);
  }
  if (!urls.length) throw new Error("Give at least one URL or --sitemap <url>.\n\n" + HELP);
  const r = await ciCheck([...new Set(urls)], { baselineFile: opt.baseline, writeBaseline: opt["write-baseline"] });
  if (json) console.log(JSON.stringify(r, null, 2));
  else {
    for (const f of r.failures) console.log(`✗ ${f.rule.padEnd(18)} ${f.url}  ${f.message}`);
    for (const w of r.warnings) console.log(`! ${w.rule.padEnd(18)} ${w.url}  ${w.message}`);
    console.log(`\n${r.checked} URLs checked: ${r.failures.length} failures, ${r.warnings.length} warnings.`);
    if (opt["write-baseline"]) console.log(`Baseline written to ${opt["write-baseline"]}.`);
  }
  if (!r.ok) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
