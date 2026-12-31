# Analytics events in your code

[Português](../pt-BR/eventos-analytics.md) · [Docs index](README.md)

Click triggers in Tag Manager break on every redesign. This package writes a small, typed analytics layer into your project instead: your code calls `track("sign_up", { method: "google" })` where the action is confirmed, and Tag Manager only forwards the events.

## The workflow

1. **Plan:** `events_plan` lists the events for your site type (store, blog, SaaS…), based on GA4 recommended events, with parameters, key events and Meta/TikTok equivalents.
2. **Scaffold:** `events_scaffold` (dry run, then `confirm: true`) writes one folder into your project, with the adapter for your framework.
3. **Wire:** the agent adds the adapter to your layout and `track()` calls where each action happens.
4. **Audit:** `events_audit` shows which events are fired (file:line), which are missing and where to add them, and raw `dataLayer`/`gtag`/`fbq` calls that should go through `track()`.
5. **Tag Manager:** `gtm_sync_events` creates the variables, triggers and GA4 tags for those events; `gtm_publish` publishes them.
6. **GA4:** `ga4_create_key_event` and `ga4_create_custom_dimension` register conversions and parameters.

## What gets written

One folder, for example `src/lib/analytics` in Next.js, `app/utils/analytics` in Nuxt 4, `assets/js/analytics` in a WordPress theme:

| File | |
| --- | --- |
| `events` | Typed catalog of the site's events (GA4 recommended names and parameters). Yours to edit. |
| `config` | Destinations, currency, page views, debug. Yours to edit. |
| `track` | `track(name, params)`: sends to every destination, fires an `analytics:track` event on `window`, calls `onTrack()` listeners. Does nothing on the server (SSR-safe). |
| `destinations` | GTM `dataLayer` (parameters in `event_params`, ecommerce in `ecommerce`, both cleared before each push so values never leak between events), GA4 `gtag`, Meta Pixel, TikTok Pixel, Microsoft UET and Clarity, each with its own event names and parameters and a shared `event_id` for deduplication. A destination whose script is not on the page is skipped. |
| `debug` | One collapsible group per event in the browser console, with tables for parameters, items and what each destination did. On by default on localhost; anywhere with `?analytics_debug=1`. Checks GA4 limits. |
| `autotrack` | `initAnalytics()`: page views on client-side navigation for any router (History API), `data-track` attributes, `window.siteAnalytics` for CMS templates. |
| adapter | `AnalyticsInit` component (React frameworks), `analytics.client` plugin (Nuxt), `Analytics.astro`, or `init.js` for script tags. |

It never loads third-party scripts: load GTM or the pixels as usual (`gtm_install_snippet` gives you the GTM code).

Microsoft UET and TikTok parameter names follow their public help pages. Check them in each tool's debugger (UET Tag Helper, TikTok Pixel Helper) before relying on them for ad optimization.

## Supported stacks

Next.js, Nuxt, SvelteKit, Astro, Remix, React Router, TanStack Start, Gatsby, Angular, Qwik, SolidStart, Vue/React/Svelte SPAs, WordPress themes, Shopify themes, Laravel, Django, Rails, Hugo, Jekyll and plain HTML. `project_scan` tells you what it detected.
