# Screenshots / Prints

Images used by the guides in `docs/en` and `docs/pt-BR`. Each file name below appears in the guides as a placeholder (`<!-- screenshot: name.png | … -->`). Add the PNG here with the exact name and run `npm run docs:images`: the image appears under each placeholder, in both languages.

As imagens usadas pelos guias. Cada nome abaixo aparece nos guias como uma marcação. Coloque o PNG aqui com o nome exato e rode `npm run docs:images`: a imagem entra abaixo de cada marcação, nos dois idiomas.

**Before saving / Antes de salvar:**
- Hide personal data: e-mails, project IDs, client IDs and secrets, API keys, site names you do not want public. / Esconda dados pessoais: e-mails, IDs de projeto, client IDs e secrets, chaves de API, sites que não quer mostrar.
- English UI if possible (the guides quote English labels). / Interface em inglês, se possível (os guias citam os rótulos em inglês).
- Crop to the relevant area, ~1400 px wide at most. Highlight the button to click with a red box. / Recorte só a área útil, no máximo ~1400 px de largura, com um retângulo vermelho no botão a clicar.

| File | Where | What to show |
| --- | --- | --- |
| `gcp-new-project.png` | [console.cloud.google.com](https://console.cloud.google.com/) → project picker | The project picker dialog with **New project** |
| `gcp-enable-api.png` | [Search Console API in the library](https://console.cloud.google.com/apis/library/searchconsole.googleapis.com) | The API page with the **Enable** button |
| `gcp-auth-get-started.png` | [Google Auth Platform → Overview](https://console.cloud.google.com/auth/overview) | The overview with **Get started** (before setup) |
| `gcp-auth-audience.png` | [Google Auth Platform → Audience](https://console.cloud.google.com/auth/audience) | **Publishing status** with **Publish app**, and **Test users** with **Add users** |
| `gcp-auth-create-client.png` | [Google Auth Platform → Clients → Create client](https://console.cloud.google.com/auth/clients) | Application type **Desktop app** selected |
| `oauth-unverified-warning.png` | Browser during `npx seo-senior-mcp auth login` | "Google hasn't verified this app" with **Advanced** expanded and **Go to … (unsafe)** |
| `oauth-consent-scopes.png` | Same flow, next screen | The permission checkboxes (Search Console, Tag Manager, Analytics) |
| `gcp-api-key-restrict.png` | [Credentials](https://console.cloud.google.com/apis/credentials) → your API key | **API restrictions** with PageSpeed Insights API and Chrome UX Report API ticked |
| `gsc-users-add.png` | [Search Console → Settings → Users and permissions](https://search.google.com/search-console/users) | The page with **Add user** (or the add-user dialog) |
| `gtm-user-management.png` | [tagmanager.google.com](https://tagmanager.google.com/) → **Admin** | Admin page with **User Management** highlighted |
| `ga4-access-management.png` | [analytics.google.com](https://analytics.google.com/) → **Admin** | **Property access management** highlighted |
| `bing-api-access.png` | [Bing Webmaster Tools](https://www.bing.com/webmasters) → **Settings → API access** | The page with **Generate API Key** |
| `claude-code-mcp-list.png` | Claude Code, type `/mcp` | The server list with `seo` connected |
| `npm-trusted-publisher.png` | npmjs.com → package **Settings → Trusted publishing** | The GitHub Actions form filled (after the first publish) |
