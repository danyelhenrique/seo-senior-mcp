# Google access

[Português](../pt-BR/acesso-google.md) · [Docs index](README.md)

Search Console, Tag Manager and GA4 tools need access to **your** Google account. The site audit, PageSpeed and web guidance tools do not: skip this page if you only need those.

Everything here is free. It takes about 10 minutes the first time.

There are two ways to connect:

| | Your Google account (OAuth) | Service account |
| --- | --- | --- |
| Best for | Your own machine | Servers, CI, shared setups |
| Sees | Everything your account already sees | Only what you share with it |
| Setup | Steps 1–6 below | [Service account](#service-account) |

## Your Google account (OAuth)

### Step 1. Create a Google Cloud project

1. Open [console.cloud.google.com](https://console.cloud.google.com/) and sign in.
2. Click the project picker at the top of the page, then **New project**.
3. Give it a name, for example `seo-mcp`, and click **Create**. Make sure it is selected in the picker afterwards.

<!-- screenshot: gcp-new-project.png | Google Cloud project picker with the New project button -->
![Google Cloud project picker with the New project button](../images/gcp-new-project.png)

A project costs nothing. You do not need to add billing for these APIs.

### Step 2. Enable the APIs

Open each link below with your project selected and click **Enable**:

| API | Used by |
| --- | --- |
| [Google Search Console API](https://console.cloud.google.com/apis/library/searchconsole.googleapis.com) | `gsc_*` tools |
| [Tag Manager API](https://console.cloud.google.com/apis/library/tagmanager.googleapis.com) | `gtm_*` tools |
| [Google Analytics Admin API](https://console.cloud.google.com/apis/library/analyticsadmin.googleapis.com) | GA4 properties, key events, custom dimensions |
| [Google Analytics Data API](https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com) | GA4 reports |
| [PageSpeed Insights API](https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com) | optional, for a higher quota ([API keys](api-keys.md)) |
| [Chrome UX Report API](https://console.cloud.google.com/apis/library/chromeuxreport.googleapis.com) | optional, for `crux_history` |

If a link does not open the right page, go to **APIs & Services → Library** and search for the name.

<!-- screenshot: gcp-enable-api.png | An API page in the API Library with the Enable button -->
![An API page in the API Library with the Enable button](../images/gcp-enable-api.png)

### Step 3. Set up the Google Auth Platform

Google calls the sign-in settings the **Google Auth Platform** (older guides call it the "OAuth consent screen").

1. Open [Google Auth Platform → Overview](https://console.cloud.google.com/auth/overview) and click **Get started**.
2. **App information:** any app name (for example `SEO MCP`) and your e-mail as the support e-mail.
3. **Audience:** choose **External**. If your console offers **Personal**, it also works for a client only you use, and its sign-in does not expire after 7 days.
4. **Contact information:** your e-mail. Accept the policy and click **Create**.

Once set up, the left menu has **Overview, Branding, Audience, Clients, Data Access** and **Verification Center**:

<!-- screenshot: gcp-auth-menu.png | Google Auth Platform menu with Overview, Branding, Audience, Clients and Data Access -->
![Google Auth Platform menu with Overview, Branding, Audience, Clients and Data Access](../images/gcp-auth-menu.png)

Then open [**Audience**](https://console.cloud.google.com/auth/audience):

- Under **Test users**, click **Add users**, add your own Google e-mail and **Save**.
- Under **Publishing status**, click **Publish app** to move it to **In production**.

If **Publish app** is greyed out with a note asking you to complete Branding, open [**Branding**](https://console.cloud.google.com/auth/branding), fill in the app name, the user support e-mail and the developer contact e-mail, click **Save**, and come back.

Why publish: while the app is in **Testing**, Google expires your sign-in after **7 days** and you would have to log in again every week. Publishing a personal app does not make it public and does not require Google's review for your own use; Google only shows an "unverified app" warning when you sign in (step 5).

<!-- screenshot: gcp-auth-audience.png | Audience page with Test users and the Publish app button -->
![Audience page with Test users and the Publish app button](../images/gcp-auth-audience.png)

### Step 4. Create the OAuth client

1. Open [**Clients**](https://console.cloud.google.com/auth/clients) and click **Create client**.
2. **Application type: Desktop app.** Any name. Click **Create**.
3. Copy the **Client ID** and the **Client secret**. Download the JSON too: Google may show the secret only once.

<!-- screenshot: gcp-auth-create-client.png | Create OAuth client ID form with Desktop app selected -->
![Create OAuth client ID form with Desktop app selected](../images/gcp-auth-create-client.png)

Treat the secret like a password: never commit it or paste it in chats or issues.

### Step 5. Sign in once

Set the two values in your terminal and run `auth login`.

macOS / Linux:

```sh
export SEO_MCP_OAUTH_CLIENT_ID="xxxx.apps.googleusercontent.com"
export SEO_MCP_OAUTH_CLIENT_SECRET="xxxx"
npx -y seo-senior-mcp auth login
```

Windows (PowerShell):

```powershell
$env:SEO_MCP_OAUTH_CLIENT_ID = "xxxx.apps.googleusercontent.com"
$env:SEO_MCP_OAUTH_CLIENT_SECRET = "xxxx"
npx -y seo-senior-mcp auth login
```

You can also put both in a `.env` file in the folder where you run the command.

The browser opens on Google's sign-in page:

1. Pick the account that has access to your Search Console, GA4 and Tag Manager.
2. Google says **"Google hasn't verified this app"**. That is expected for your own client: click **Continue**. After you publish the app (step 3) the screen changes: a red box says to continue only if you trust the developer (you), with the link **Go to SEO MCP (unsafe)**. Click it. On older screens the same link is under **Advanced**. The "app" is the client you just created.

<!-- screenshot: oauth-unverified-warning.png | Google hasn't verified this app warning with the Continue button -->
![Google hasn't verified this app warning with the Continue button](../images/oauth-unverified-warning.png)

3. Click **Select all** (or tick every permission) and click **Continue**. If you leave one out, the tools of that service fail with a permission error.

<!-- screenshot: oauth-consent-scopes.png | Consent screen with Select all and the permission checkboxes -->
![Consent screen with Select all and the permission checkboxes](../images/oauth-consent-scopes.png)

The terminal prints `Signed in.` The token is saved in `~/.seo-senior-mcp/oauth-token.json`, readable only by your user.

```sh
npx -y seo-senior-mcp auth status   # who is signed in, which mode
npx -y seo-senior-mcp auth logout   # deletes the token
```

### Step 6. Give the MCP server the same values

The server refreshes the token with the client ID and secret, so it needs them too. Add them to your client config as shown in [Getting started](getting-started.md#2-add-the-server-to-your-client) (`-e` in Claude Code, the `env` block elsewhere), and restart the client.

Ask your agent: *"Run seo_auth_status, then gsc_list_sites."* You should see your Search Console properties.

## Service account

Use this on servers and in CI, or when you want the server to see only specific properties.

1. In the same Cloud project, open [**IAM & Admin → Service accounts**](https://console.cloud.google.com/iam-admin/serviceaccounts) and click **Create service account**. No project roles are needed.
2. Open the account, go to **Keys → Add key → Create new key → JSON**. Keep the file private.
3. Copy the account's e-mail (`name@project.iam.gserviceaccount.com`) and add it as a user in each tool:

| Tool | Where | Permission |
| --- | --- | --- |
| Search Console | Property → **Settings → Users and permissions → Add user** ([direct link](https://search.google.com/search-console/users)) | **Full** (Restricted for read only) |
| Tag Manager | **Admin → User Management** (account or container column) → **+ → Add users** | Container: **Publish** to publish, **Edit** otherwise |
| GA4 | **Admin → Property access management → + → Add users** | **Editor** (Viewer for read only) |

<!-- screenshot: gsc-users-add.png | Search Console Users and permissions page with the Add user button -->
![Search Console Users and permissions page with the Add user button](../images/gsc-users-add.png)
<!-- screenshot: gtm-user-management.png | Tag Manager Admin page with User Management highlighted -->
![Tag Manager Admin page with User Management highlighted](../images/gtm-user-management.png)
<!-- screenshot: ga4-access-management.png | GA4 Admin with Property access management highlighted -->
![GA4 Admin with Property access management highlighted](../images/ga4-access-management.png)

4. Set two variables in the server config:

```sh
SEO_MCP_AUTH=service-account
GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/key.json
```

## What the server can do with this access

The sign-in asks for read **and** write scopes for Search Console, Tag Manager and Analytics, so that the write tools can work. Every write tool is a dry run by default: it shows what would change and only applies it when called again with `confirm: true`, after you approve. See [Safety](../../README.md#safety).
