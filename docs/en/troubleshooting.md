# Troubleshooting

[Português](../pt-BR/solucao-de-problemas.md) · [Docs index](README.md)

Start with `npx -y seo-senior-mcp auth status`, or ask the agent to run `seo_auth_status`: it says what is configured and what is missing.

## The server does not show up in my client

- Run `npx -y seo-senior-mcp --help` in a terminal. If it fails, fix Node first: version 22 or later (`node --version`).
- Restart the client after editing its config. In Claude Code, `/mcp` lists servers and their errors.
- **Windows, Claude Desktop:** if `npx` is not found, use `"command": "cmd"` and `"args": ["/c", "npx", "-y", "seo-senior-mcp"]`.
- Behind a proxy or offline, `npx` cannot download the package. Install it once with `npm install -g seo-senior-mcp` and use `"command": "seo-senior-mcp"`.

## `auth login` fails or does nothing

| Message or symptom | Fix |
| --- | --- |
| `Missing SEO_MCP_OAUTH_CLIENT_ID / SEO_MCP_OAUTH_CLIENT_SECRET` | The two variables are not set **in the terminal where you run the command**. Set them as shown in [Google access, step 5](google-access.md#step-5-sign-in-once), or put them in a `.env` in that folder. |
| The browser does not open | Copy the URL printed in the terminal into your browser. |
| `Login timed out after 5 minutes.` | Run `auth login` again and finish the Google screens within 5 minutes. |
| `Google did not return a refresh token` | Remove the app at [myaccount.google.com/permissions](https://myaccount.google.com/permissions), then run `auth login` again. |
| `Error 400: redirect_uri_mismatch` | The client is not a **Desktop app**. Create a new client of that type ([step 4](google-access.md#step-4-create-the-oauth-client)). |
| `Error 403: access_denied` | Your e-mail is not a test user and the app is in Testing. Add yourself under **Audience → Test users**, or publish the app. |
| "Google hasn't verified this app" | Expected: **Advanced → Go to … (unsafe)**. It is your own client. |
| Some permission boxes were left unticked | Run `auth logout`, then `auth login` again and tick all of them. |

## The agent says "Google access is not set up yet"

The server has no token. Run `auth login` in a terminal (Google access, [step 5](google-access.md#step-5-sign-in-once)), and make sure the server config has the same client ID and secret ([step 6](google-access.md#step-6-give-the-mcp-server-the-same-values)).

## Google tools fail after a week

The app is still in **Testing**, where Google expires sign-ins after 7 days. Publish it in **Google Auth Platform → Audience → Publish app**, then run `auth login` again. See [Google access, step 3](google-access.md#step-3-set-up-the-google-auth-platform).

## Search Console, GA4 or Tag Manager return 403 or an empty list

- The API is not enabled in your Cloud project: enable it ([step 2](google-access.md#step-2-enable-the-apis)) and wait a minute.
- The signed-in account (or the service account) has no access to that property. Check in the tool's own user settings.
- In Search Console, use the property exactly as `gsc_list_sites` lists it: `sc-domain:example.com` for a domain property, `https://example.com/` for a URL-prefix property.

## PageSpeed returns 429

The anonymous quota is shared. Set `PAGESPEED_API_KEY` ([API keys](api-keys.md#pagespeed-insights-and-chrome-ux-report)).

## The audit says a page is client-rendered

The crawler reads the HTML the server sends, like search engines do on their first pass. If titles, text or links only appear after JavaScript runs, that is the finding: render them on the server (SSR or static generation).

## The site blocks the crawler

Some firewalls block unknown bots. Allow the user agent `seo-senior-mcp`, or set `SEO_MCP_USER_AGENT` to one your firewall allows. The crawler keeps concurrency low (a few requests at a time).

## Still stuck

Open an [issue](https://github.com/danyelhenrique/seo-senior-mcp/issues) with the command, the message and your Node version. Never paste tokens, client secrets or API keys.
