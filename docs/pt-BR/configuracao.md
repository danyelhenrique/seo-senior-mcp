# Configuração

[English](../en/configuration.md) · [Índice](README.md)

Tudo é configurado por variáveis de ambiente. Elas podem ficar na configuração do seu cliente MCP (bloco `env`, ou `-e` no Claude Code), no seu terminal ou num arquivo `.env` na pasta onde o servidor inicia. Valores já definidos no ambiente têm prioridade sobre o `.env`.

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `SEO_MCP_AUTH` | `oauth` | `oauth` (sua conta Google) ou `service-account` |
| `SEO_MCP_OAUTH_CLIENT_ID` | nenhum | Client ID do cliente OAuth **Desktop app** ([Acesso ao Google](acesso-google.md)) |
| `SEO_MCP_OAUTH_CLIENT_SECRET` | nenhum | O secret dele |
| `GOOGLE_APPLICATION_CREDENTIALS` | nenhum | Caminho da chave JSON da conta de serviço |
| `SEO_MCP_HOME` | `~/.seo-senior-mcp` | Onde ficam o token OAuth e os snapshots |
| `PAGESPEED_API_KEY` | nenhum | Mais cota no PageSpeed; também usada no CrUX ([Chaves de API](chaves-de-api.md)) |
| `CRUX_API_KEY` | nenhum | Chave do Chrome UX Report para o `crux_history`, se for outra |
| `BING_WEBMASTER_API_KEY` | nenhum | Libera as ferramentas `bing_*` |
| `INDEXNOW_KEY` | nenhum | Chave padrão do `indexnow_submit` |
| `SEO_MCP_USER_AGENT` | `Mozilla/5.0 (compatible; seo-senior-mcp/…)` | User agent do rastreador do site |

## Arquivos que o servidor grava

| Caminho | Conteúdo |
| --- | --- |
| `~/.seo-senior-mcp/oauth-token.json` | Token de renovação do OAuth (permissão 600). Apagado pelo `auth logout`. |
| `~/.seo-senior-mcp/snapshots/<host>/` | Resultados do `seo_snapshot`, comparados pelo `seo_compare_snapshots` |

No seu projeto, só o `events_scaffold` grava arquivos, e só quando chamado com `confirm: true` depois da sua aprovação. O `check --write-baseline <arquivo>` grava o arquivo que você indicar. O `indexnow_setup` só devolve o conteúdo do arquivo da chave: quem o adiciona ao site é você.

## Política dos guias de web (`.mwgrc`)

As ferramentas de [guias de web](guias-web.md) leem um arquivo JSON opcional `.mwgrc` no seu projeto. Ele é procurado da pasta do projeto até a raiz do repositório; o `~/.mwgrc` só vale fora de um repositório.

```json
{ "baseline": "newly", "allowOriginTrials": false, "allowVolatileFeatures": false }
```

- `baseline`: `widely` (padrão), `newly`, `limited` ou um ano, como `2024`. Diz ao agente quais fallbacks de navegador ele pode dispensar.
- `allowOriginTrials` / `allowVolatileFeatures`: guias que dependem disso ficam bloqueados até uma pessoa mudar para `true`.
