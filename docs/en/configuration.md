# Configuration

[Português](../pt-BR/configuracao.md) · [Docs index](README.md)

Everything is configured with environment variables, set in your MCP client config (`env` block, or `-e` in Claude Code), in your shell, or in a `.env` file in the folder the server starts in. Values already set in the environment win over `.env`.

| Variable | Default | What it does |
| --- | --- | --- |
| `SEO_MCP_AUTH` | `oauth` | `oauth` (your Google account) or `service-account` |
| `SEO_MCP_OAUTH_CLIENT_ID` | none | OAuth **Desktop app** client ID ([Google access](google-access.md)) |
| `SEO_MCP_OAUTH_CLIENT_SECRET` | none | Its secret |
| `GOOGLE_APPLICATION_CREDENTIALS` | none | Path to the service account JSON key |
| `SEO_MCP_HOME` | `~/.seo-senior-mcp` | Where the OAuth token and snapshots are stored |
| `PAGESPEED_API_KEY` | none | Higher PageSpeed quota; also used for CrUX ([API keys](api-keys.md)) |
| `CRUX_API_KEY` | none | Chrome UX Report key for `crux_history`, if different |
| `BING_WEBMASTER_API_KEY` | none | Enables the `bing_*` tools |
| `INDEXNOW_KEY` | none | Default key for `indexnow_submit` |
| `SEO_MCP_USER_AGENT` | `Mozilla/5.0 (compatible; seo-senior-mcp/…)` | User agent of the site crawler |

## Files the server writes

| Path | Content |
| --- | --- |
| `~/.seo-senior-mcp/oauth-token.json` | OAuth refresh token (mode 600). Deleted by `auth logout`. |
| `~/.seo-senior-mcp/snapshots/<host>/` | `seo_snapshot` results, compared by `seo_compare_snapshots` |

In your project, only `events_scaffold` writes files, and only when called with `confirm: true` after you approve. `check --write-baseline <file>` writes the file you name. `indexnow_setup` only returns the key file's content: you add it to the site.

## Web guidance policy (`.mwgrc`)

The [web guidance](web-guidance.md) tools read an optional `.mwgrc` JSON file in your project (looked up from the project folder to the repository root; `~/.mwgrc` only outside a repository):

```json
{ "baseline": "newly", "allowOriginTrials": false, "allowVolatileFeatures": false }
```

- `baseline`: `widely` (default), `newly`, `limited` or a year such as `2024`. Tells the agent which browser fallbacks it can skip.
- `allowOriginTrials` / `allowVolatileFeatures`: guides that rely on these stay withheld until a person sets them to `true`.
