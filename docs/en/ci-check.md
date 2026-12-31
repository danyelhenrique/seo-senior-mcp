# CI check

[Português](../pt-BR/checagem-ci.md) · [Docs index](README.md)

`seo-senior-mcp check` checks your live site after a deploy and exits with code 1 when SEO broke. It needs no Google access.

## What fails the check

- a page that cannot be fetched, or answers with an HTTP error (4xx/5xx)
- `noindex` (meta robots or `X-Robots-Tag`)
- missing `<title>` or canonical
- invalid structured data, or JSON-LD missing a property Google requires
- soft 404s (a "not found" page answering 200)
- an empty or unreachable sitemap

With a **baseline** it also fails when a canonical changes, an indexable page becomes `noindex`, or hreflang links or structured data types disappear. Other page warnings (slow response, long titles…) are printed without failing the check.

## Commands

```sh
# Check the URLs in a sitemap (default limit: 50)
npx -y seo-senior-mcp check --sitemap https://example.com/sitemap.xml --limit 500

# Check specific URLs
npx -y seo-senior-mcp check https://example.com/ https://example.com/pricing

# Save a baseline once and commit it
npx -y seo-senior-mcp check --sitemap https://example.com/sitemap.xml --write-baseline seo-baseline.json

# Compare against the baseline after each deploy
npx -y seo-senior-mcp check --sitemap https://example.com/sitemap.xml --baseline seo-baseline.json

# Machine-readable output
npx -y seo-senior-mcp check --sitemap https://example.com/sitemap.xml --json
```

When the sitemap has more URLs than `--limit`, the check warns that only the first ones were checked.

## GitHub Actions

After your deploy job:

```yaml
seo:
  runs-on: ubuntu-latest
  needs: deploy
  steps:
    - uses: actions/checkout@v4   # only needed for --baseline
    - uses: actions/setup-node@v4
      with:
        node-version: 22
    - run: npx -y seo-senior-mcp check --sitemap https://example.com/sitemap.xml --limit 500 --baseline seo-baseline.json
```

If your host deploys on its own (Vercel, Netlify, Coolify…), run the check on a schedule and after the deploy workflow finishes:

```yaml
on:
  schedule:
    - cron: "30 9 * * *"
  workflow_run:
    workflows: [deploy]
    types: [completed]
```

Give the new version a few minutes to go live before checking (`sleep 300` as a first step works).

## From the agent

`seo_ci_check` runs the same check from your MCP client, for example right after you deploy.
