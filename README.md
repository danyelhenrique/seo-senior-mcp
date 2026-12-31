<p align="center"><img src="https://raw.githubusercontent.com/danyelhenrique/seo-senior-mcp/main/assets/banner.png" alt="seo-senior-mcp" width="100%"></p>

<h1 align="center">seo-senior-mcp</h1>

[![npm](https://img.shields.io/npm/v/seo-senior-mcp)](https://www.npmjs.com/package/seo-senior-mcp)
[![ci](https://github.com/danyelhenrique/seo-senior-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/danyelhenrique/seo-senior-mcp/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/seo-senior-mcp)](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/LICENSE)

**English** · [Português](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/README.pt-BR.md)

An MCP server that works like a senior SEO for **any** website. Your AI agent (Claude Code, Claude Desktop, Cursor, VS Code and others) gets 51 tools to audit pages and whole sites, read Google Search Console, GA4, PageSpeed Insights, CrUX and Bing Webmaster Tools, manage Google Tag Manager, check how ready the site is for AI search, and fix what it finds with Chrome's [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance), turning it all into changes in your code.

- **No login needed** for audits, PageSpeed and web guidance.
- **Your own Google account** for Search Console, Tag Manager and GA4: you only see what you already have access to.
- **Safe by default.** Every tool that changes something runs as a dry run and returns the plan. It applies the change only when called again with `confirm: true`, after you approve.
- **Free.** Every API it uses is free. The package is MIT.

It adapts to the kind of site (online store, marketplace, blog, SaaS, landing page, portfolio, local business, services, corporate, docs) and to the stack: Next.js, Nuxt, SvelteKit, Astro, Remix, Angular, WordPress, Shopify themes, Laravel, Django, Rails, Hugo, plain HTML and more. Client-only rendering is reported as an SEO risk.

## Quick start

Requires Node.js 22 or later.

```sh
# Claude Code
claude mcp add seo -- npx -y seo-senior-mcp
```

Claude Desktop, Cursor and other clients:

```json
{
  "mcpServers": {
    "seo": { "command": "npx", "args": ["-y", "seo-senior-mcp"] }
  }
}
```

Then ask your agent:

> Use the senior_seo prompt on https://example.com

or *"Audit https://example.com and give me the top 5 fixes"*, *"Why is my LCP slow? Fix it."*

Step by step for each client: [Getting started](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/getting-started.md).

## What it does

| Area | |
| --- | --- |
| **Audit** | On-page SEO of a URL or a whole sitemap (titles, canonicals, robots, hreflang, headings, Open Graph, JSON-LD, images, links, soft 404s), cross-page checks, robots.txt, structured data validation, PageSpeed with real-user Core Web Vitals. |
| **Search Console** | Performance queries, striking-distance and low-CTR opportunities, cannibalization, URL inspection, bulk index coverage, sitemaps. |
| **GA4** | Properties, streams, any report, organic landing pages, key events and custom dimensions. |
| **Tag Manager** | Containers and workspaces, Google tag, GA4 events, ready-made recipes (scroll, outbound clicks, downloads, forms), Consent Mode v2, publishing with a change list. |
| **Indexing** | IndexNow, Bing Webmaster Tools. |
| **Content** | Missing query terms per page, keyword ideas and gaps, orphan pages and internal links. |
| **AI search** | robots.txt per AI crawler, llms.txt, Markdown versions, author and date signals. |
| **Monitoring** | 40 weeks of CrUX history, snapshots and comparisons, a CI check that fails deploys when SEO breaks. |
| **Analytics in your code** | A typed `track()` layer written into your project for your framework, audited against your code and synced to Tag Manager and GA4. |
| **Web guidance** | Maps findings like slow LCP, INP or render-blocking scripts to Chrome's vetted guides, bundled and offline, so the fix uses the right modern code and fallbacks. |

All tools: [Tools reference](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/tools.md). The **`senior_seo`** prompt runs the whole workflow: baseline, diagnosis, a prioritized plan, implementation with your approval, verification.

## Documentation

| Guide | |
| --- | --- |
| [Getting started](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/getting-started.md) | Install in each client, first prompts |
| [Google access](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/google-access.md) | Search Console, GA4 and Tag Manager, step by step with screenshots |
| [API keys](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/api-keys.md) | PageSpeed and CrUX, Bing, IndexNow |
| [Tools reference](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/tools.md) | All 51 tools |
| [Web guidance](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/web-guidance.md) | Fixing findings with Modern Web Guidance |
| [Analytics events](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/analytics-events.md) | Typed events in your code |
| [CI check](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/ci-check.md) | Fail deploys that break SEO |
| [Configuration](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/configuration.md) | Environment variables and files |
| [Troubleshooting](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/troubleshooting.md) | Common errors and fixes |
| [Architecture](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/en/architecture.md) | Code layout and development |

## Safety

- Write tools never run without `confirm: true`. Agents are told to show you the dry-run plan and ask first.
- `gtm_publish` lists every pending workspace change before publishing, and refuses to publish while there are merge conflicts.
- Tokens stay on your machine (`~/.seo-senior-mcp`, readable only by you). The server only talks to Google, Bing and IndexNow APIs and to the sites you ask it to audit.
- No telemetry.

## Author

Made by [Danyel Henrique](https://danyelhenrique.tech). I write about SEO, web development and this project on my blog, [Big Steppers](https://bigsteppers.com.br/): read [the full article about seo-senior-mcp](https://bigsteppers.com.br/post/seo-senior-mcp) (in Portuguese; the site also has an English edition).

## License

[MIT](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/LICENSE). Bundled guide content from [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance) © Google and contributors, CC-BY 4.0.
