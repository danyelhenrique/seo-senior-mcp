# Solução de problemas

[English](../en/troubleshooting.md) · [Índice](README.md)

Comece por `npx -y seo-senior-mcp auth status`, ou peça ao agente para rodar `seo_auth_status`: ele diz o que está configurado e o que falta.

## O servidor não aparece no meu cliente

- Rode `npx -y seo-senior-mcp --help` num terminal. Se falhar, resolva o Node primeiro: versão 22 ou mais nova (`node --version`).
- Reinicie o cliente depois de editar a configuração. No Claude Code, o `/mcp` lista os servidores e os erros.
- **Windows, Claude Desktop:** se o `npx` não for encontrado, use `"command": "cmd"` e `"args": ["/c", "npx", "-y", "seo-senior-mcp"]`.
- Atrás de um proxy ou sem internet, o `npx` não consegue baixar o pacote. Instale uma vez com `npm install -g seo-senior-mcp` e use `"command": "seo-senior-mcp"`.

## O `auth login` falha ou não faz nada

| Mensagem ou sintoma | Como resolver |
| --- | --- |
| `Missing SEO_MCP_OAUTH_CLIENT_ID / SEO_MCP_OAUTH_CLIENT_SECRET` | As duas variáveis não estão definidas **no terminal onde você roda o comando**. Defina como no [Acesso ao Google, passo 5](acesso-google.md#passo-5-entre-uma-vez), ou coloque-as num `.env` nessa pasta. |
| O navegador não abre | Copie para o navegador a URL que aparece no terminal. |
| `Login timed out after 5 minutes.` | Rode `auth login` de novo e termine as telas do Google em até 5 minutos. |
| `Google did not return a refresh token` | Remova o app em [myaccount.google.com/permissions](https://myaccount.google.com/permissions) e rode `auth login` de novo. |
| `Error 400: redirect_uri_mismatch` | O cliente não é **Desktop app**. Crie um cliente novo desse tipo ([passo 4](acesso-google.md#passo-4-crie-o-cliente-oauth)). |
| `Error 403: access_denied` | O seu e-mail não é usuário de teste e o app está em Testing. Adicione-se em **Audience → Test users**, ou publique o app. |
| "O Google não verificou este app" | É esperado: **Avançado → Acessar … (não seguro)**. O cliente é seu. |
| Ficaram permissões desmarcadas | Rode `auth logout`, depois `auth login` de novo e marque todas. |

## O agente diz "Google access is not set up yet"

O servidor não tem token. Rode `auth login` num terminal ([Acesso ao Google, passo 5](acesso-google.md#passo-5-entre-uma-vez)) e confira se a configuração do servidor tem o mesmo client ID e o mesmo secret ([passo 6](acesso-google.md#passo-6-passe-os-mesmos-valores-ao-servidor-mcp)).

## As ferramentas do Google param depois de uma semana

O app ainda está em **Testing**, e nesse modo o Google expira o login em 7 dias. Publique em **Google Auth Platform → Audience → Publish app** e rode `auth login` de novo. Veja [Acesso ao Google, passo 3](acesso-google.md#passo-3-configure-a-google-auth-platform).

## Search Console, GA4 ou Tag Manager devolvem 403 ou lista vazia

- A API não está ativada no seu projeto do Cloud: ative ([passo 2](acesso-google.md#passo-2-ative-as-apis)) e espere um minuto.
- A conta conectada (ou a conta de serviço) não tem acesso a essa propriedade. Confira nas configurações de usuários da própria ferramenta.
- No Search Console, use a propriedade exatamente como o `gsc_list_sites` mostra: `sc-domain:exemplo.com.br` para propriedade de domínio, `https://exemplo.com.br/` para prefixo de URL.

## O PageSpeed devolve 429

A cota anônima é compartilhada. Defina `PAGESPEED_API_KEY` ([Chaves de API](chaves-de-api.md#pagespeed-insights-e-chrome-ux-report)).

## A auditoria diz que a página renderiza no cliente

O rastreador lê o HTML que o servidor envia, como os buscadores fazem na primeira passada. Se títulos, texto ou links só aparecem depois que o JavaScript roda, esse é o achado: renderize no servidor (SSR ou geração estática).

## O site bloqueia o rastreador

Alguns firewalls bloqueiam robôs desconhecidos. Libere o user agent `seo-senior-mcp`, ou defina `SEO_MCP_USER_AGENT` com um que o firewall aceite. O rastreador faz poucas requisições ao mesmo tempo.

## Ainda com problema

Abra uma [issue](https://github.com/danyelhenrique/seo-senior-mcp/issues) com o comando, a mensagem e a versão do Node. Nunca cole tokens, client secrets ou chaves de API.
