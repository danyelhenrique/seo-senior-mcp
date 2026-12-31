<p align="center"><img src="https://raw.githubusercontent.com/danyelhenrique/seo-senior-mcp/main/assets/banner.png" alt="seo-senior-mcp" width="100%"></p>

<h1 align="center">seo-senior-mcp</h1>

[![npm](https://img.shields.io/npm/v/seo-senior-mcp)](https://www.npmjs.com/package/seo-senior-mcp)
[![ci](https://github.com/danyelhenrique/seo-senior-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/danyelhenrique/seo-senior-mcp/actions/workflows/ci.yml)
[![licença](https://img.shields.io/npm/l/seo-senior-mcp)](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/LICENSE)

[English](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/README.md) · **Português**

Um servidor MCP que trabalha como um SEO sênior para **qualquer** site. Seu agente de IA (Claude Code, Claude Desktop, Cursor, VS Code e outros) ganha 51 ferramentas para:
- auditar páginas e sites inteiros;
- ler Google Search Console, GA4, PageSpeed Insights, CrUX e Bing Webmaster Tools;
- gerenciar o Google Tag Manager;
- ver se o site está pronto para a busca por IA;
- corrigir o que encontrar com o [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance) do Chrome, transformando tudo em mudanças no seu código.

- **Sem login** para auditorias, PageSpeed e guias de web.
- **Com a sua própria conta Google** para Search Console, Tag Manager e GA4: você só vê o que já tem acesso.
- **Seguro por padrão.** Toda ferramenta que altera algo roda como simulação (dry run) e devolve o plano. A mudança só é aplicada numa nova chamada com `confirm: true`, depois que você aprova.
- **De graça.** Todas as APIs usadas são gratuitas. O pacote é MIT.

Ele se adapta ao tipo de site (loja, marketplace, blog, SaaS, landing page, portfólio, negócio local, serviços, institucional, documentação) e à stack: Next.js, Nuxt, SvelteKit, Astro, Remix, Angular, WordPress, temas Shopify, Laravel, Django, Rails, Hugo, HTML puro e outras. Renderização só no cliente aparece como risco de SEO.

## Começo rápido

Precisa do Node.js 22 ou mais novo.

```sh
# Claude Code
claude mcp add seo -- npx -y seo-senior-mcp
```

Claude Desktop, Cursor e outros clientes:

```json
{
  "mcpServers": {
    "seo": { "command": "npx", "args": ["-y", "seo-senior-mcp"] }
  }
}
```

Depois peça ao agente:

> Use o prompt senior_seo em https://exemplo.com.br

ou *"Audite https://exemplo.com.br e me dê as 5 correções mais importantes"*, *"Por que meu LCP está lento? Corrija."*

Passo a passo para cada cliente: [Primeiros passos](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/primeiros-passos.md).

## O que ele faz

| Área | |
| --- | --- |
| **Auditoria** | SEO on-page de uma URL ou de um sitemap inteiro (títulos, canonical, robots, hreflang, headings, Open Graph, JSON-LD, imagens, links, soft 404), checagens entre páginas, robots.txt, validação de dados estruturados, PageSpeed com Core Web Vitals de usuários reais. |
| **Search Console** | Consultas de desempenho, oportunidades quase no topo e com CTR baixo, canibalização, inspeção de URL, cobertura do índice em lote, sitemaps. |
| **GA4** | Propriedades, streams, qualquer relatório, páginas de entrada orgânicas, eventos-chave e dimensões personalizadas. |
| **Tag Manager** | Contêineres e workspaces, tag do Google, eventos do GA4, receitas prontas (rolagem, cliques externos, downloads, formulários), Consent Mode v2, publicação com a lista de mudanças. |
| **Indexação** | IndexNow, Bing Webmaster Tools. |
| **Conteúdo** | Termos de busca que faltam em cada página, ideias de palavras-chave e lacunas, páginas órfãs e links internos. |
| **Busca por IA** | robots.txt por robô de IA, llms.txt, versões em Markdown, sinais de autor e data. |
| **Monitoramento** | 40 semanas de histórico do CrUX, snapshots e comparações, uma checagem de CI que barra o deploy quando o SEO quebra. |
| **Analytics no seu código** | Uma camada tipada de `track()` escrita no seu projeto para o seu framework, auditada contra o código e sincronizada com o Tag Manager e o GA4. |
| **Guias de web** | Liga achados como LCP lento, INP ou scripts que bloqueiam a renderização aos guias revisados do Chrome, embutidos e offline, para que a correção use o código moderno certo e os fallbacks necessários. |

Todas as ferramentas: [Referência das ferramentas](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/ferramentas.md). O prompt **`senior_seo`** roda o fluxo completo: linha de base, diagnóstico, plano priorizado, implementação com a sua aprovação e verificação.

## Documentação

| Guia | |
| --- | --- |
| [Primeiros passos](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/primeiros-passos.md) | Instalação em cada cliente, primeiros pedidos |
| [Acesso ao Google](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/acesso-google.md) | Search Console, GA4 e Tag Manager, passo a passo com prints |
| [Chaves de API](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/chaves-de-api.md) | PageSpeed e CrUX, Bing, IndexNow |
| [Ferramentas](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/ferramentas.md) | As 51 ferramentas |
| [Guias de web](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/guias-web.md) | Corrigir os achados com o Modern Web Guidance |
| [Eventos de analytics](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/eventos-analytics.md) | Eventos tipados no seu código |
| [Checagem no CI](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/checagem-ci.md) | Barrar deploys que quebram o SEO |
| [Configuração](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/configuracao.md) | Variáveis de ambiente e arquivos |
| [Solução de problemas](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/solucao-de-problemas.md) | Erros comuns e como resolver |
| [Arquitetura](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/docs/pt-BR/arquitetura.md) | Organização do código e desenvolvimento |

## Segurança

- Ferramentas de escrita nunca rodam sem `confirm: true`. O agente é instruído a mostrar o plano da simulação e pedir sua aprovação antes.
- O `gtm_publish` lista todas as mudanças pendentes do workspace antes de publicar e se recusa a publicar se houver conflito.
- Os tokens ficam na sua máquina (`~/.seo-senior-mcp`, legível só pelo seu usuário). O servidor só conversa com as APIs do Google, do Bing e do IndexNow e com os sites que você pedir para auditar.
- Sem telemetria.

## Autor

Feito por [Danyel Henrique](https://danyelhenrique.tech). Escrevo sobre SEO, desenvolvimento web e este projeto no meu blog, o [Big Steppers](https://bigsteppers.com.br/): leia [o artigo completo sobre o seo-senior-mcp](https://bigsteppers.com.br/post/seo-senior-mcp).

## Licença

[MIT](https://github.com/danyelhenrique/seo-senior-mcp/blob/main/LICENSE). O conteúdo dos guias do [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance) embutido é © Google e colaboradores, CC-BY 4.0.
