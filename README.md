# seo-senior-mcp

An MCP server that works like a senior SEO for **any** website. It audits pages and whole sites, reads Google Search Console, GA4, PageSpeed Insights, CrUX and Bing Webmaster Tools, manages Google Tag Manager, checks how ready the site is for AI search, and writes a typed analytics layer into your project.

It adapts to the kind of site (online store, marketplace, blog, SaaS, landing page, portfolio, local business, services, corporate, docs) and to the stack: Next.js, Nuxt, SvelteKit, Astro, Remix, React Router, TanStack Start, Gatsby, Angular, Qwik, SolidStart, Vue/React/Svelte SPAs, WordPress, Shopify themes, Laravel, Django, Rails, Hugo, Jekyll and plain HTML. Server-rendered and client-rendered sites are both handled, and client-only rendering is reported as an SEO risk. Your AI agent (Claude Code, Claude Desktop, Cursor and others) turns the findings into code changes in your project.

- **No login needed** for site audits and PageSpeed.
- **Your own Google account** for Search Console, Tag Manager and GA4: you only see the properties you already have access to.
- **Safe by default.** Every tool that changes a Google service runs as a dry run and returns the plan. It applies the change only when called again with `confirm: true`, after you approve.

## Tools

| Area | Tool | What it does |
| --- | --- | --- |
| Setup | `seo_auth_status` | Shows whether Google access is configured. |
| Profile | `seo_site_profile` | Site type(s), platform/framework, server- vs client-rendered, installed tags (GTM, GA4, Meta, TikTok, UET, Clarity, consent), expected structured data, a checklist for the type and the events to measure. |
| Profile | `project_scan` | Reads the site's repository: framework, SSR/SSG/SPA, TypeScript or JavaScript, trackers already in the code. |
| Events | `events_plan` | Events for the site type, from GA4 recommended events: parameters, key events, Meta/TikTok equivalents, custom dimensions. |
| Events | `events_scaffold` | Writes the analytics folder into the project (see below), with the adapter for its framework (with confirm). |
| Events | `events_audit` | Finds which events the code fires (file:line), which are missing and where to add them, and raw dataLayer/gtag/fbq calls. |
| Events | `gtm_sync_events` | Creates the GTM variables, triggers and GA4 tags (including ecommerce) for the code's events (with confirm). |
| GA4 | `ga4_create_custom_dimension` | Registers an event parameter as a custom dimension (with confirm). |
| Audit | `seo_audit_page` | On-page SEO of one URL: title, description, canonical, robots, hreflang, headings, Open Graph, JSON-LD, images, links, word count, with prioritized issues. |
| Audit | `seo_audit_site` | Crawls the sitemap (up to `limit` URLs). Adds cross-page checks: duplicate titles and descriptions, non-indexable or redirecting URLs in the sitemap, hreflang without return links. |
| Audit | `seo_robots` | Reads robots.txt, lists declared sitemaps and detects a "block everything" rule. |
| Audit | `seo_pagespeed` | Core Web Vitals from real users (CrUX), Lighthouse scores, the biggest opportunities and failed SEO audits. |
| Search Console | `gsc_list_sites`, `gsc_query` | Lists properties and runs raw performance queries (query, page, country, device, date). |
| Search Console | `gsc_opportunities` | Striking-distance queries, low CTR for the position, cannibalization, pages losing clicks. |
| Search Console | `gsc_inspect_url` | Index status, the canonical Google picked, last crawl, rich results. |
| Search Console | `gsc_sitemaps`, `gsc_submit_sitemap` | Lists sitemaps and submits one (with confirm). |
| Tag Manager | `gtm_list_containers`, `gtm_workspace` | Lists containers and shows the tags, triggers and variables in a workspace. |
| Tag Manager | `gtm_install_snippet` | Returns the GTM code for `<head>` and `<body>`, for the agent to add to your project. |
| Tag Manager | `gtm_add_google_tag`, `gtm_add_ga4_event`, `gtm_upsert` | Creates or updates tags, triggers and variables (with confirm). |
| Tag Manager | `gtm_publish` | Creates a version and publishes it (with confirm). |
| GA4 | `ga4_list_properties`, `ga4_data_streams` | Lists properties and web streams, with the G-XXXX measurement ID. |
| GA4 | `ga4_report`, `ga4_organic_landing_pages` | Any Data API report, plus organic landing pages with engagement and key events. |
| GA4 | `ga4_create_key_event` | Marks an event as a key event, i.e. a conversion (with confirm). |
| Indexing | `gsc_index_coverage` | Inspects sitemap URLs in bulk and groups them by index state, with the reason and Google's chosen canonical. |
| Indexing | `indexnow_setup`, `indexnow_submit` | Creates the IndexNow key file and notifies Bing, Yandex and others about new or changed URLs (with confirm). |
| Indexing | `bing_sites`, `bing_query_stats`, `bing_submit_urls` | Bing Webmaster Tools: sites, search queries, URL submission (with confirm). |
| Content | `seo_optimize_page` | Crosses the queries a page ranks for with its title, description, headings and text, and lists the missing terms. |
| Content | `seo_keyword_ideas` | Ideas and questions from Google Autocomplete; with Search Console, split into covered topics and gaps. |
| Content | `seo_link_analysis` | Orphan and deep pages, broken or redirecting links, and internal-link suggestions. |
| Rich results | `seo_structured_data` | Validates JSON-LD against Google's required and recommended properties per type. |
| AI search | `seo_ai_readiness` | robots.txt per AI crawler (search vs training), llms.txt, Markdown versions, author and date signals. |
| Tag Manager | `gtm_recipe` | Ready-made tracking: scroll depth, outbound clicks, downloads, forms, clicks on a given text (with confirm). |
| Tag Manager | `gtm_consent_mode` | Consent Mode v2 defaults, by region, plus the code for your cookie banner (with confirm). |
| Monitoring | `crux_history` | Up to 40 weeks of real-user LCP, INP and CLS. |
| Monitoring | `seo_snapshot`, `seo_compare_snapshots` | Saves the SEO state of the site (and Search Console clicks) and compares it with the previous run. |
| Monitoring | `seo_ci_check` | Regression gate for deploys; also available as the `check` CLI command. |
| Web guidance | `web_guidance_for_findings` | Maps Core Web Vitals, Lighthouse ids and audit codes to the web-platform guides that fix them. |
| Web guidance | `web_guidance_search`, `web_guidance_get`, `web_guidance_list` | Searches and reads Chrome's Modern Web Guidance (bundled, offline), respecting the project's `.mwgrc`. |

The **`senior_seo`** prompt runs the full workflow: baseline, diagnosis, a prioritized plan, implementation with your approval, then verification.

## Web guidance

Finding a problem is half the job; the fix has to be good code. The server bundles [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance), the Chrome team's 200+ vetted guides on performance, CSS, HTML, accessibility, forms and security, with browser support (Baseline) and the fallbacks to keep. Nothing to install: it comes as a dependency, searches offline and does not start the guidance CLI, so no telemetry is sent.

- `web_guidance_for_findings` takes what `seo_pagespeed` and `seo_audit_page` report (`render-blocking-resources`, `LARGEST_CONTENTFUL_PAINT_MS`, `INP`, `img-size-missing`…) and returns the guides to read. SEO-only findings (titles, canonicals) come back as unmapped.
- The project's `.mwgrc` is respected: `"baseline": "newly"` (or a year) tells the agent which fallbacks to skip, and guides that rely on origin trials or still-changing features stay withheld until a person sets `allowOriginTrials` / `allowVolatileFeatures`.

The guidance code lives in `src/domains/guidance/`: `source.ts` is the only file that knows the package's layout, `policy.ts` reads `.mwgrc`, `service.ts` is the API the tools call and `seo-map.ts` maps findings to search queries (not to guide ids, so new guide versions keep working).

Guide content © Google and contributors, CC-BY 4.0; code Apache-2.0.

## Architecture

```
src/
  core/      config, environment, Google sign-in and HTTP client
  domains/   the SEO logic, with no knowledge of MCP (the CLI and CI reuse it)
    audit/     page and site audit, robots, structured data, site profile, AI readiness, PageSpeed
    google/    Search Console, GA4, Tag Manager, indexing (IndexNow, Bing)
    content/   page optimization, keyword ideas, internal links
    monitor/   snapshots, CI check, CrUX history
    events/    analytics events: catalog, plan, scaffold, audit
    guidance/  Modern Web Guidance
  tools/     one file per tool group: validates input with zod and calls a domain
  prompts/   the senior_seo workflow
  server.ts  creates the server and registers each group
  cli.ts     serve, auth, check
```

One rule keeps it simple: tools hold no logic, and domains never import MCP. A new area gets its own folder in `domains/` and a file in `tools/`.

## Analytics in your code

`events_scaffold` writes one folder (for example `src/lib/analytics` in Next.js, `app/utils/analytics` in Nuxt 4, `assets/js/analytics` in a WordPress theme):

| File | |
| --- | --- |
| `events` | Typed catalog of the site's events (GA4 recommended names and parameters). Yours to edit. |
| `config` | Destinations, currency, page views, debug. Yours to edit. |
| `track` | `track(name, params)`: sends to every destination, fires an `analytics:track` event on `window`, calls `onTrack()` listeners. Does nothing on the server (SSR-safe). |
| `destinations` | GTM `dataLayer` (parameters in `event_params`, ecommerce in `ecommerce`, both cleared before each push so values never leak between events), GA4 `gtag`, Meta Pixel, TikTok Pixel, Microsoft UET and Clarity, each with its own event names and parameters and a shared `event_id` for deduplication. A destination whose script is not on the page is skipped. |
| `debug` | One collapsible 📊 group per event in the browser console, with tables for parameters, items and what each destination did. On by default on localhost; anywhere with `?analytics_debug=1`. Checks GA4 limits. |
| `autotrack` | `initAnalytics()`: page views on client-side navigation for any router (History API), `data-track` attributes, `window.siteAnalytics` for CMS templates. |
| adapter | `AnalyticsInit` component (React frameworks), `analytics.client` plugin (Nuxt), `Analytics.astro`, or `init.js` for script tags. |

It never loads third-party scripts: load GTM or the pixels as usual (`gtm_install_snippet`).

Microsoft UET and TikTok parameter names follow their public help pages. Check them in each tool's debugger (UET Tag Helper, TikTok Pixel Helper) before relying on them for ad optimization.

## Install

```sh
# Claude Code
claude mcp add seo -- npx -y seo-senior-mcp

# Any client (JSON config)
{
  "mcpServers": {
    "seo": {
      "command": "npx",
      "args": ["-y", "seo-senior-mcp"],
      "env": {
        "SEO_MCP_OAUTH_CLIENT_ID": "…apps.googleusercontent.com",
        "SEO_MCP_OAUTH_CLIENT_SECRET": "…",
        "PAGESPEED_API_KEY": "…"
      }
    }
  }
}
```

The audit tools work right away. Set up Google access to use Search Console, Tag Manager and GA4.

## Google access

Everything below is free.

### Option A: your Google account (OAuth, recommended)

1. In [Google Cloud console](https://console.cloud.google.com/), create a project or pick an existing one.
2. Open **APIs & Services → Library** and enable:
   - Google Search Console API
   - Tag Manager API
   - Google Analytics Admin API
   - Google Analytics Data API
   - PageSpeed Insights API (optional)
3. Set up **APIs & Services → OAuth consent screen**:
   - User type: External.
   - Add your e-mail as a test user.
   - Publish the app ("In production") so the sign-in does not expire after 7 days. Google shows an "unverified app" warning, which is expected for a personal client: click *Advanced → Continue*.
4. In **APIs & Services → Credentials → Create credentials → OAuth client ID**, choose type **Desktop app**. Copy the client ID and the secret.
5. Set `SEO_MCP_OAUTH_CLIENT_ID` and `SEO_MCP_OAUTH_CLIENT_SECRET` in your shell, then sign in once:
   ```sh
   npx seo-senior-mcp auth login
   ```
   The browser opens. Approve, and the refresh token is saved in `~/.seo-senior-mcp/oauth-token.json` (readable only by you).
6. Add the same two variables to the MCP server config (see Install).

`npx seo-senior-mcp auth status` shows the current state. `npx seo-senior-mcp auth logout` removes the token.

### Option B: service account (servers, CI)

1. In the same Cloud project, open **IAM & Admin → Service accounts**, create one and download a JSON key.
2. Add the service account's e-mail as a user in each tool:
   - Search Console: Settings → Users and permissions (Full).
   - Tag Manager: Admin → User Management (Publish, if it should publish).
   - GA4: Admin → Property access management (Editor).
3. Set `SEO_MCP_AUTH=service-account` and `GOOGLE_APPLICATION_CREDENTIALS=/path/key.json`.

### PageSpeed and CrUX key (optional)

Anonymous PageSpeed calls share a small daily quota. Create an API key under **Credentials → API key**, enable the **Chrome UX Report API** too, restrict the key to these two APIs, and set it as `PAGESPEED_API_KEY`. `crux_history` uses `CRUX_API_KEY` if set, else this key.

### Bing Webmaster Tools (optional)

In [Bing Webmaster Tools](https://www.bing.com/webmasters), open **Settings → API access → API key** and set it as `BING_WEBMASTER_API_KEY`. Bing also feeds Copilot and ChatGPT search.

### IndexNow (optional)

Run `indexnow_setup`: it gives you a key and a key file to add to your site (for example `public/<key>.txt`). Deploy, then set `INDEXNOW_KEY`.

## CI check

`seo-senior-mcp check` fails a deploy (exit code 1) on HTTP errors, unexpected `noindex`, missing title or canonical, and invalid structured data. With a baseline, it also fails when canonicals change or hreflang or structured data disappear. It needs no Google access.

```sh
# Save a baseline once, and commit it
npx seo-senior-mcp check --sitemap https://example.com/sitemap.xml --limit 50 --write-baseline seo-baseline.json

# After each deploy
npx seo-senior-mcp check --sitemap https://example.com/sitemap.xml --limit 50 --baseline seo-baseline.json
```

GitHub Actions:

```yaml
seo:
  runs-on: ubuntu-latest
  needs: deploy
  steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-node@v4
      with: { node-version: 22 }
    - run: npx -y seo-senior-mcp check --sitemap https://example.com/sitemap.xml --limit 50 --baseline seo-baseline.json
```

## Environment variables

| Variable | Default | |
| --- | --- | --- |
| `SEO_MCP_AUTH` | `oauth` | `oauth` or `service-account` |
| `SEO_MCP_OAUTH_CLIENT_ID` / `SEO_MCP_OAUTH_CLIENT_SECRET` | none | OAuth Desktop client |
| `GOOGLE_APPLICATION_CREDENTIALS` | none | Service account JSON |
| `SEO_MCP_HOME` | `~/.seo-senior-mcp` | Where the OAuth token and snapshots are stored |
| `PAGESPEED_API_KEY` | none | Higher PageSpeed quota (and CrUX, if `CRUX_API_KEY` is unset) |
| `CRUX_API_KEY` | none | Chrome UX Report API key for `crux_history` |
| `BING_WEBMASTER_API_KEY` | none | Bing Webmaster Tools tools |
| `INDEXNOW_KEY` | none | Default key for `indexnow_submit` |
| `SEO_MCP_USER_AGENT` | `seo-senior-mcp/0.1` | User agent used by the site crawler |

## Safety

- Write tools never run without `confirm: true`. Agents are told to show you the dry-run plan and ask first.
- `gtm_publish` lists every pending workspace change before publishing, and refuses to publish while there are merge conflicts.
- Tokens stay on your machine. The server only talks to Google APIs and to the sites you ask it to audit.

## License

MIT
