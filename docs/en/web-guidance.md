# Web guidance

[Português](../pt-BR/guias-web.md) · [Docs index](README.md)

Finding a problem is half the job: the fix has to be good code. The server bundles [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance), the Chrome team's 200+ vetted guides on performance, CSS, HTML, accessibility, forms, security and UI patterns. Each guide gives the modern way to do it, its browser support (Baseline) and the fallbacks to keep.

- **Nothing to install.** It ships as a dependency of this package.
- **Offline.** The search index and the guides are local files. No API key, no network.
- **No telemetry.** The server imports the search directly; the guidance CLI, which has its own telemetry, never runs.

## How the agent uses it

1. `seo_pagespeed` or `seo_audit_page` reports findings, such as `render-blocking-resources`, `LARGEST_CONTENTFUL_PAINT_MS` rated slow, or `img-size-missing`.
2. `web_guidance_for_findings` turns them into topics and the guides for each one:

   | Finding | Topic | Guides |
   | --- | --- | --- |
   | `LCP`, `prioritize-lcp-image`, `lcp-lazy-loaded` | lcp | `optimize-image-priority`, `optimize-preload-priority` |
   | `INP` | inp | `identify-inp-causes`, `break-up-long-tasks` |
   | `CLS`, `img-size-missing`, `unsized-images` | cls | `calculate-with-intrinsic-sizes`, `visually-stable-font-fallbacks` |
   | `render-blocking-resources`, `unused-javascript` | scripts | `optimize-script-priority`, `identify-heavy-scripts` |
   | `server-response-time`, `TTFB` | ttfb | `out-of-order-html-streaming`, `improve-next-page-load-performance` |

   Findings with no front-end fix (titles, canonicals, sitemaps) come back as `unmapped`.
3. `web_guidance_get` returns the full guides. The agent writes the fix following them.

The `senior_seo` prompt already does this. You can also ask directly: *"My INP is poor on mobile. Find the right guides and fix it."*

## Search and read guides yourself

- `web_guidance_search` takes a 2–5 word task, without framework or app names: `"lazy load images"`, `"light dismiss dialog"`, `"break up long tasks"`.
- `web_guidance_get` reads up to 5 guides by id.
- `web_guidance_list` lists the 17 categories, or the guides in one.

## Your browser-support target

By default the guides assume **Baseline Widely available** and include fallbacks for anything newer. Set your target in a `.mwgrc` file at the root of your project:

```json
{ "baseline": "newly" }
```

`baseline` accepts `widely`, `newly`, `limited` or a year (`2024`). Each guide then starts with a note telling the agent which fallbacks to skip.

## Experimental features

19 guides rely on origin trials or features that may still change. They are **withheld**: the tool returns why, and the agent uses a standard cross-browser solution instead. Only a person can opt in, in `.mwgrc`:

```json
{ "allowOriginTrials": true, "allowVolatileFeatures": true }
```

The tools never write `.mwgrc`. `~/.mwgrc` applies only outside a repository.

## Updates

The guides update with this package. Updating `seo-senior-mcp` brings the version of Modern Web Guidance it was tested with. `web_guidance_list` shows the bundled version.

## License

Guide content © Google and contributors, [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/); the library is Apache-2.0. Every `web_guidance_get` result carries the attribution.
