# Getting started

[Português](../pt-BR/primeiros-passos.md) · [Docs index](README.md)

This page takes you from nothing to your first audit in about five minutes. Google access (Search Console, GA4, Tag Manager) is a separate, optional step: [Google access](google-access.md).

## 1. Requirements

- **Node.js 22 or later.** Check with `node --version`. Download from [nodejs.org](https://nodejs.org/) if needed.
- **An MCP client:** Claude Code, Claude Desktop, Cursor, VS Code (Copilot agent mode), Windsurf or any client that runs stdio MCP servers.

Nothing else: the package bundles everything it needs, including the web guidance library.

## 2. Add the server to your client

The server name used across these docs is `seo`. Use any name you like.

### Claude Code

```sh
claude mcp add seo -- npx -y seo-senior-mcp
```

With Google access and a PageSpeed key (see [Google access](google-access.md)):

```sh
claude mcp add seo \
  -e SEO_MCP_OAUTH_CLIENT_ID=xxxx.apps.googleusercontent.com \
  -e SEO_MCP_OAUTH_CLIENT_SECRET=xxxx \
  -e PAGESPEED_API_KEY=xxxx \
  -- npx -y seo-senior-mcp
```

Add `--scope project` to share the server with your team through a `.mcp.json` file in the repository. Keep secrets out of that file: put them in each person's environment instead.

Check it with `/mcp` inside Claude Code: `seo` should show as connected.

<!-- screenshot: claude-code-mcp-list.png | Claude Code /mcp list with the seo server connected -->

### Claude Desktop

Open **Settings → Developer → Edit Config**. It opens `claude_desktop_config.json`:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "seo": {
      "command": "npx",
      "args": ["-y", "seo-senior-mcp"],
      "env": {
        "SEO_MCP_OAUTH_CLIENT_ID": "xxxx.apps.googleusercontent.com",
        "SEO_MCP_OAUTH_CLIENT_SECRET": "xxxx",
        "PAGESPEED_API_KEY": "xxxx"
      }
    }
  }
}
```

Restart Claude Desktop. The `env` block is optional: without it, the audit tools still work.

### Cursor

**Settings → MCP → Add new MCP server**, or edit `~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` (one project) with the same `mcpServers` block as Claude Desktop.

### VS Code (agent mode)

Create `.vscode/mcp.json`:

```json
{
  "servers": {
    "seo": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "seo-senior-mcp"]
    }
  }
}
```

### Any other client

Command `npx`, arguments `-y seo-senior-mcp`, transport stdio. Environment variables are listed in [Configuration](configuration.md).

## 3. First prompts

The audit tools need no login. Try:

- *"Use the senior_seo prompt on https://example.com"*: the full workflow (baseline, diagnosis, prioritized plan).
- *"Audit https://example.com with seo_audit_site, limit 50, and list the top 5 issues."*
- *"Run seo_pagespeed on my home page, then use web_guidance_for_findings for what failed."*
- *"What does seo_ai_readiness say about my site?"*

In Claude Code you can also run the prompt directly: `/mcp__seo__senior_seo https://example.com`.

## 4. Next steps

| I want to… | Read |
| --- | --- |
| See Search Console, GA4 and Tag Manager data | [Google access](google-access.md) |
| Raise the PageSpeed quota, use Bing or IndexNow | [API keys](api-keys.md) |
| Block deploys that break SEO | [CI check](ci-check.md) |
| Fix performance with the right modern code | [Web guidance](web-guidance.md) |
| Add typed analytics events to my site | [Analytics events](analytics-events.md) |
| See every tool | [Tools reference](tools.md) |
| Fix a problem | [Troubleshooting](troubleshooting.md) |
