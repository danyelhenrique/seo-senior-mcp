# Architecture and development

[Português](../pt-BR/arquitetura.md) · [Docs index](README.md)

## Layout

```
src/
  core/      config, environment, Google sign-in and HTTP client
  domains/   the SEO logic, with no knowledge of MCP (the CLI and CI reuse it)
    audit/     page and site audit, robots, structured data, site profile, AI readiness, PageSpeed
    google/    Search Console, GA4, Tag Manager, indexing (IndexNow, Bing)
    content/   page optimization, keyword ideas, internal links
    monitor/   snapshots, CI check, CrUX history
    events/    analytics events: catalog, plan, scaffold, audit
    guidance/  Modern Web Guidance (bundled)
  tools/     one file per tool group: validates input with zod and calls a domain
  prompts/   the senior_seo workflow
  server.ts  creates the server and registers each group
  cli.ts     serve, auth, check
  index.ts   library exports
templates/   the analytics layer written into users' projects (TS), compiled into src/domains/events/templates.gen.ts
scripts/     template generator, docs image helper
docs/        these guides (en, pt-BR) and their screenshots
```

**One rule keeps it simple: tools hold no logic, and domains never import MCP.** A new area gets its own folder in `domains/` and a file in `tools/`, registered in `server.ts`.

### Web guidance

`domains/guidance/source.ts` is the only file that knows the layout of the `modern-web-guidance` package. If a new version moves things, only that file changes. `policy.ts` reads `.mwgrc`, `service.ts` is what the tools call, and `seo-map.ts` maps findings to search queries (not to guide ids, so new guide versions keep working).

## Develop

```sh
git clone https://github.com/danyelhenrique/seo-senior-mcp
cd seo-senior-mcp
npm install
npm run build          # generates templates, type-checks them, compiles to dist/
npm run dev            # runs src/cli.ts with tsx
node dist/cli.js --help
```

Point your MCP client at your local build to try changes:

```sh
claude mcp add seo-dev -- node /absolute/path/seo-senior-mcp/dist/cli.js
```

`npm run typecheck` is what CI runs, on Node 22 and 24.

## Conventions

- Tool names: `area_action` in snake_case (`gsc_query`, `web_guidance_get`).
- Descriptions are written for the agent: what the tool returns, when to use it, and "Dry run unless confirm=true" for writes.
- Annotations: `readOnlyHint: true` for reads; writes take the shared `confirm` argument and never act without it.
- Errors come back as readable text through `run()` in `tools/shared.ts`, not as exceptions.
- No secrets in code, logs or tool output.

## Docs screenshots

Screens are marked in the docs as one-line placeholders:

```md
<!-- screenshot: gcp-auth-audience.png | Audience page with the Publish app button -->
```

Put the image in `docs/images/` with that name and run `npm run docs:images`: it adds the image right under each placeholder, in both languages. The list of screens is in [docs/images/README.md](../images/README.md).
