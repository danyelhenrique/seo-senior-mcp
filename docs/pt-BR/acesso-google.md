# Acesso ao Google

[English](../en/google-access.md) · [Índice](README.md)

As ferramentas de Search Console, Tag Manager e GA4 precisam de acesso à **sua** conta Google. Auditoria, PageSpeed e guias de web não precisam: pule esta página se só vai usar essas.

Tudo aqui é de graça. Na primeira vez leva uns 10 minutos.

Há dois jeitos de conectar:

| | Sua conta Google (OAuth) | Conta de serviço |
| --- | --- | --- |
| Melhor para | Seu computador | Servidores, CI, uso compartilhado |
| Enxerga | Tudo o que a sua conta já enxerga | Só o que você compartilhar com ela |
| Configuração | Passos 1 a 6 abaixo | [Conta de serviço](#conta-de-serviço) |

## Sua conta Google (OAuth)

### Passo 1. Crie um projeto no Google Cloud

1. Abra o [console.cloud.google.com](https://console.cloud.google.com/) e entre com a sua conta.
2. Clique no seletor de projetos no topo da página e depois em **New project** (Novo projeto).
3. Dê um nome, por exemplo `seo-mcp`, e clique em **Create** (Criar). Confira se ele ficou selecionado no seletor.

<!-- screenshot: gcp-new-project.png | Seletor de projetos do Google Cloud com o botão New project -->
![Seletor de projetos do Google Cloud com o botão New project](../images/gcp-new-project.png)

O projeto não custa nada. Não precisa cadastrar cobrança para estas APIs.

### Passo 2. Ative as APIs

Com o projeto selecionado, abra cada link abaixo e clique em **Enable** (Ativar):

| API | Usada por |
| --- | --- |
| [Google Search Console API](https://console.cloud.google.com/apis/library/searchconsole.googleapis.com) | ferramentas `gsc_*` |
| [Tag Manager API](https://console.cloud.google.com/apis/library/tagmanager.googleapis.com) | ferramentas `gtm_*` |
| [Google Analytics Admin API](https://console.cloud.google.com/apis/library/analyticsadmin.googleapis.com) | propriedades do GA4, eventos-chave, dimensões |
| [Google Analytics Data API](https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com) | relatórios do GA4 |
| [PageSpeed Insights API](https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com) | opcional, para mais cota ([Chaves de API](chaves-de-api.md)) |
| [Chrome UX Report API](https://console.cloud.google.com/apis/library/chromeuxreport.googleapis.com) | opcional, para o `crux_history` |

Se algum link não abrir a página certa, vá em **APIs & Services → Library** e busque pelo nome.

<!-- screenshot: gcp-enable-api.png | Página de uma API na biblioteca, com o botão Enable -->
![Página de uma API na biblioteca, com o botão Enable](../images/gcp-enable-api.png)

### Passo 3. Configure a Google Auth Platform

O Google chama as configurações de login de **Google Auth Platform**. Guias mais antigos chamam de "tela de consentimento OAuth".

1. Abra [Google Auth Platform → Overview](https://console.cloud.google.com/auth/overview) e clique em **Get started** (Começar).
2. **App information:** qualquer nome (por exemplo `SEO MCP`) e o seu e-mail como e-mail de suporte.
3. **Audience:** escolha **External**. Se o seu console oferecer **Personal**, ela também serve para um cliente que só você usa, e o login não expira em 7 dias.
4. **Contact information:** o seu e-mail. Aceite a política e clique em **Create**.

Depois de configurada, o menu da esquerda tem **Overview, Branding, Audience, Clients, Data Access** e **Verification Center**:

<!-- screenshot: gcp-auth-menu.png | Menu da Google Auth Platform com Overview, Branding, Audience, Clients e Data Access -->
![Menu da Google Auth Platform com Overview, Branding, Audience, Clients e Data Access](../images/gcp-auth-menu.png)

Depois abra [**Audience**](https://console.cloud.google.com/auth/audience):

- Em **Test users**, clique em **Add users**, adicione o seu próprio e-mail do Google e clique em **Save**.
- Em **Publishing status**, clique em **Publish app** para passar para **In production**.

Se o **Publish app** estiver cinza, com um aviso pedindo para completar o Branding, abra [**Branding**](https://console.cloud.google.com/auth/branding), preencha o nome do app, o e-mail de suporte e o e-mail de contato do desenvolvedor, clique em **Save** e volte.

Por que publicar: enquanto o app está em **Testing**, o Google expira o seu login em **7 dias**, e você teria de entrar de novo toda semana. Publicar um app pessoal não o torna público e não exige revisão do Google para o seu próprio uso. O Google só mostra o aviso de "app não verificado" na hora de entrar (passo 5).

<!-- screenshot: gcp-auth-audience.png | Página Audience com Test users e o botão Publish app -->
![Página Audience com Test users e o botão Publish app](../images/gcp-auth-audience.png)

### Passo 4. Crie o cliente OAuth

1. Abra [**Clients**](https://console.cloud.google.com/auth/clients) e clique em **Create client**.
2. **Application type: Desktop app** (App para computador). Qualquer nome. Clique em **Create**.
3. Copie o **Client ID** e o **Client secret**. Baixe também o JSON: o Google pode mostrar o secret uma única vez.

<!-- screenshot: gcp-auth-create-client.png | Formulário Create OAuth client ID com Desktop app selecionado -->
![Formulário Create OAuth client ID com Desktop app selecionado](../images/gcp-auth-create-client.png)

Trate o secret como uma senha: nunca faça commit dele nem cole em chats ou issues.

### Passo 5. Entre uma vez

Defina os dois valores no terminal e rode `auth login`.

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

Você também pode colocar os dois num arquivo `.env` na pasta onde roda o comando.

O navegador abre na tela de login do Google:

1. Escolha a conta que tem acesso ao seu Search Console, GA4 e Tag Manager.
2. O Google diz **"O Google não verificou este app"**. Isso é esperado para um cliente seu: clique em **Continuar**. Depois que você publica o app (passo 3) a tela muda: uma caixa vermelha diz para continuar só se você confia no desenvolvedor (você mesmo), com o link **Go to SEO MCP (unsafe)** (Acessar SEO MCP (não seguro)). Clique nele. Em telas mais antigas o mesmo link fica em **Avançado**. O "app" é o cliente que você acabou de criar.

<!-- screenshot: oauth-unverified-warning.png | Aviso "O Google não verificou este app" com o botão Continue -->
![Aviso "O Google não verificou este app" com o botão Continue](../images/oauth-unverified-warning.png)

3. Clique em **Selecionar tudo** (ou marque cada permissão) e em **Continuar**. Se deixar alguma de fora, as ferramentas daquele serviço falham com erro de permissão.

<!-- screenshot: oauth-consent-scopes.png | Tela de consentimento com Select all e as caixas de permissão -->
![Tela de consentimento com Select all e as caixas de permissão](../images/oauth-consent-scopes.png)

O terminal mostra `Signed in.` O token fica salvo em `~/.seo-senior-mcp/oauth-token.json`, legível só pelo seu usuário.

```sh
npx -y seo-senior-mcp auth status   # quem está conectado e em qual modo
npx -y seo-senior-mcp auth logout   # apaga o token
```

### Passo 6. Passe os mesmos valores ao servidor MCP

O servidor renova o token com o client ID e o secret, então ele também precisa deles. Adicione-os à configuração do seu cliente como em [Primeiros passos](primeiros-passos.md#2-adicione-o-servidor-ao-seu-cliente) (`-e` no Claude Code, o bloco `env` nos outros) e reinicie o cliente.

Peça ao agente: *"Rode seo_auth_status e depois gsc_list_sites."* As suas propriedades do Search Console devem aparecer.

## Conta de serviço

Use em servidores e no CI, ou quando quiser que o servidor veja só algumas propriedades.

1. No mesmo projeto do Cloud, abra [**IAM & Admin → Service accounts**](https://console.cloud.google.com/iam-admin/serviceaccounts) e clique em **Create service account**. Não precisa de papéis no projeto.
2. Abra a conta, vá em **Keys → Add key → Create new key → JSON**. Guarde o arquivo em segurança.
3. Copie o e-mail da conta (`nome@projeto.iam.gserviceaccount.com`) e adicione-o como usuário em cada ferramenta:

| Ferramenta | Onde | Permissão |
| --- | --- | --- |
| Search Console | Propriedade → **Configurações → Usuários e permissões → Adicionar usuário** ([link direto](https://search.google.com/search-console/users)) | **Completo** (Restrito para só leitura) |
| Tag Manager | **Administrador → Gerenciamento de usuários** (coluna da conta ou do contêiner) → **+ → Adicionar usuários** | Contêiner: **Publicar** para publicar, senão **Editar** |
| GA4 | **Administrador → Gerenciamento de acesso à propriedade → + → Adicionar usuários** | **Editor** (Leitor para só leitura) |

<!-- screenshot: gsc-users-add.png | Página Usuários e permissões do Search Console com o botão Adicionar usuário -->
![Página Usuários e permissões do Search Console com o botão Adicionar usuário](../images/gsc-users-add.png)
<!-- screenshot: gtm-user-management.png | Página Administrador do Tag Manager com Gerenciamento de usuários em destaque -->
![Página Administrador do Tag Manager com Gerenciamento de usuários em destaque](../images/gtm-user-management.png)
<!-- screenshot: ga4-access-management.png | Administrador do GA4 com Gerenciamento de acesso à propriedade em destaque -->
![Administrador do GA4 com Gerenciamento de acesso à propriedade em destaque](../images/ga4-access-management.png)

4. Defina duas variáveis na configuração do servidor:

```sh
SEO_MCP_AUTH=service-account
GOOGLE_APPLICATION_CREDENTIALS=/caminho/absoluto/chave.json
```

## O que o servidor pode fazer com esse acesso

O login pede permissões de leitura **e** de escrita para Search Console, Tag Manager e Analytics, para que as ferramentas de escrita funcionem. Toda ferramenta de escrita é uma simulação por padrão: mostra o que mudaria e só aplica numa nova chamada com `confirm: true`, depois que você aprova. Veja [Segurança](../../README.pt-BR.md#segurança).
