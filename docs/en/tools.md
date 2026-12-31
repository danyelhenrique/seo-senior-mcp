# Tools reference

[Português](../pt-BR/ferramentas.md) · [Docs index](README.md)

51 tools and one prompt. **Needs** says what a tool requires: nothing, Google access ([setup](google-access.md)), an API key ([setup](api-keys.md)) or a repository path on your machine. ✍️ marks tools that change something: they are a dry run unless called with `confirm: true`, after you approve the plan.

## Prompt

| Prompt | What it does |
| --- | --- |
| `senior_seo` | The full senior-SEO workflow for a site: baseline, diagnosis (indexing → demand → experience → rich results → architecture → content → AI search), a prioritized plan, implementation with your approval, verification. Arguments: `site`, optional `goal`. |

## Setup and profile

| Tool | What it does | Needs |
| --- | --- | --- |
| `seo_auth_status` | Whether Google access is configured, and how to set it up. | |
| `seo_site_profile` | Site type(s) (store, blog, SaaS, portfolio, local business…), platform and framework, server- vs client-rendered, installed tags (GTM, GA4, Meta, TikTok, UET, Clarity, consent), expected structured data, a checklist for the type. | |
| `project_scan` | Reads the site's repository: framework, SSR/SSG/SPA, TypeScript or JavaScript, trackers already in the code. | repo path |

## Audit

| Tool | What it does | Needs |
| --- | --- | --- |
| `seo_audit_page` | One URL: status, title, description, canonical, robots, hreflang, headings, Open Graph, Twitter card, JSON-LD, images, links, word count, soft 404, with prioritized issues. | |
| `seo_audit_site` | Crawls the sitemap (up to `limit` URLs) and adds cross-page checks: duplicate titles and descriptions, non-indexable or redirecting URLs in the sitemap, hreflang without return links. | |
| `seo_robots` | robots.txt, declared sitemaps, "block everything" rules. | |
| `seo_pagespeed` | Real-user Core Web Vitals (CrUX) for the page and origin, Lighthouse scores, biggest opportunities, failed SEO audits. | key recommended |
| `seo_structured_data` | Validates JSON-LD against Google's required and recommended properties per type. | |

## Search Console

| Tool | What it does | Needs |
| --- | --- | --- |
| `gsc_list_sites` | Properties your account can access, with permission level. | Google |
| `gsc_query` | Raw performance data by query, page, country, device, date. | Google |
| `gsc_opportunities` | Striking-distance queries, low CTR for the position, cannibalization, pages losing clicks. | Google |
| `gsc_inspect_url` | Index status, Google's chosen canonical, last crawl, rich results. | Google |
| `gsc_index_coverage` | Inspects sitemap URLs in bulk, grouped by index state with the reason. | Google |
| `gsc_sitemaps` | Submitted sitemaps and their status. | Google |
| `gsc_submit_sitemap` ✍️ | Submits a sitemap. | Google |

## GA4

| Tool | What it does | Needs |
| --- | --- | --- |
| `ga4_list_properties` | Accounts and properties. | Google |
| `ga4_data_streams` | Web streams with the `G-XXXX` measurement ID. | Google |
| `ga4_report` | Any Data API report (dimensions, metrics, filters). | Google |
| `ga4_organic_landing_pages` | Organic landing pages with engagement and key events. | Google |
| `ga4_create_key_event` ✍️ | Marks an event as a key event (conversion). | Google |
| `ga4_create_custom_dimension` ✍️ | Registers an event parameter as a custom dimension. | Google |

## Tag Manager

| Tool | What it does | Needs |
| --- | --- | --- |
| `gtm_list_containers` | Accounts and containers. | Google |
| `gtm_workspace` | Tags, triggers and variables in a workspace. | Google |
| `gtm_install_snippet` | The GTM code for `<head>` and `<body>`, for the agent to add to your project. | |
| `gtm_add_google_tag` ✍️ | Adds the Google tag for a GA4 measurement ID on all pages. | Google |
| `gtm_add_ga4_event` ✍️ | Adds a GA4 event tag fired by an existing trigger. | Google |
| `gtm_upsert` ✍️ | Creates or updates any tag, trigger or variable. | Google |
| `gtm_recipe` ✍️ | Ready-made tracking: scroll depth, outbound clicks, downloads, forms, clicks on a text. | Google |
| `gtm_consent_mode` ✍️ | Consent Mode v2 defaults by region, plus the code for your cookie banner. | Google |
| `gtm_sync_events` ✍️ | Creates the variables, triggers and GA4 tags for the events your code pushes. | Google |
| `gtm_publish` ✍️ | Lists pending changes, creates a version and publishes it. | Google |

## Indexing

| Tool | What it does | Needs |
| --- | --- | --- |
| `indexnow_setup` | Generates an IndexNow key and the file your site must serve. | |
| `indexnow_submit` ✍️ | Notifies Bing, Yandex and others about new or changed URLs. | IndexNow key |
| `bing_sites` | Your sites in Bing Webmaster Tools. | Bing key |
| `bing_query_stats` | Bing search queries with clicks, impressions and average position. | Bing key |
| `bing_submit_urls` ✍️ | Submits URLs to Bing. | Bing key |

## Content and links

| Tool | What it does | Needs |
| --- | --- | --- |
| `seo_optimize_page` | Crosses the queries a page ranks for with its title, description, headings and text; lists missing terms. | Google for queries |
| `seo_keyword_ideas` | Ideas and questions from Google Autocomplete; with Search Console, split into covered topics and gaps. | |
| `seo_link_analysis` | Orphan and deep pages, broken or redirecting links, internal-link suggestions. | |

## AI search

| Tool | What it does | Needs |
| --- | --- | --- |
| `seo_ai_readiness` | robots.txt per AI crawler (search vs training), llms.txt, Markdown versions, author and date signals. | |

## Monitoring

| Tool | What it does | Needs |
| --- | --- | --- |
| `crux_history` | Up to 40 weeks of real-user LCP, INP and CLS. | key |
| `seo_snapshot` ✍️ | Saves the site's SEO state (and Search Console clicks) under `~/.seo-senior-mcp/snapshots`. | |
| `seo_compare_snapshots` | Compares the last two snapshots. | |
| `seo_ci_check` | Regression gate for deploys (same as the `check` CLI command, see [CI check](ci-check.md)). | |

## Analytics events in your code

See [Analytics events](analytics-events.md).

| Tool | What it does | Needs |
| --- | --- | --- |
| `events_plan` | Events for the site type, from GA4 recommended events: parameters, key events, Meta/TikTok equivalents, custom dimensions. | |
| `events_scaffold` ✍️ | Writes the typed analytics folder into your project, with the adapter for its framework. | repo path |
| `events_audit` | Which events the code fires (file:line), which are missing and where to add them, raw `dataLayer`/`gtag`/`fbq` calls. | repo path |

## Web guidance

See [Web guidance](web-guidance.md).

| Tool | What it does | Needs |
| --- | --- | --- |
| `web_guidance_for_findings` | Maps Core Web Vitals, Lighthouse ids and audit codes to the guides that fix them. | |
| `web_guidance_search` | Searches the 200+ guides with a short task description. | |
| `web_guidance_get` | Reads up to 5 guides in full (Markdown). | |
| `web_guidance_list` | Categories, or the guides in one category. | |
