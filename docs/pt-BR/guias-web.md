# Guias de web

[English](../en/web-guidance.md) · [Índice](README.md)

Achar o problema é metade do trabalho: a correção precisa ser código bom. O servidor traz embutido o [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance), mais de 200 guias revisados pelo time do Chrome sobre performance, CSS, HTML, acessibilidade, formulários, segurança e padrões de interface. Cada guia mostra o jeito moderno de fazer, o suporte nos navegadores (Baseline) e os fallbacks que devem ficar.

- **Nada para instalar.** Ele vem como dependência deste pacote.
- **Offline.** O índice de busca e os guias são arquivos locais. Sem chave de API, sem rede.
- **Sem telemetria.** O servidor importa a busca direto; o CLI dos guias, que tem telemetria própria, nunca roda.

## Como o agente usa

1. O `seo_pagespeed` ou o `seo_audit_page` aponta achados, como `render-blocking-resources`, `LARGEST_CONTENTFUL_PAINT_MS` lento ou `img-size-missing`.
2. O `web_guidance_for_findings` transforma cada achado num assunto e nos guias desse assunto:

   | Achado | Assunto | Guias |
   | --- | --- | --- |
   | `LCP`, `prioritize-lcp-image`, `lcp-lazy-loaded` | lcp | `optimize-image-priority`, `optimize-preload-priority` |
   | `INP` | inp | `identify-inp-causes`, `break-up-long-tasks` |
   | `CLS`, `img-size-missing`, `unsized-images` | cls | `calculate-with-intrinsic-sizes`, `visually-stable-font-fallbacks` |
   | `render-blocking-resources`, `unused-javascript` | scripts | `optimize-script-priority`, `identify-heavy-scripts` |
   | `server-response-time`, `TTFB` | ttfb | `out-of-order-html-streaming`, `improve-next-page-load-performance` |

   Achados sem correção de front-end (títulos, canonical, sitemaps) voltam como `unmapped`.
3. O `web_guidance_get` devolve os guias completos, e o agente escreve a correção seguindo-os.

O prompt `senior_seo` já faz isso. Você também pode pedir direto: *"Meu INP está ruim no celular. Ache os guias certos e corrija."*

## Buscar e ler guias você mesmo

- O `web_guidance_search` recebe uma tarefa de 2 a 5 palavras, em inglês e sem nome de framework ou de app: `"lazy load images"`, `"light dismiss dialog"`, `"break up long tasks"`.
- O `web_guidance_get` lê até 5 guias pelo id.
- O `web_guidance_list` lista as 17 categorias, ou os guias de uma.

## Os navegadores que você precisa suportar

Por padrão, os guias assumem **Baseline Widely available** e incluem fallbacks para tudo o que é mais novo. Defina o seu alvo num arquivo `.mwgrc` na raiz do projeto:

```json
{ "baseline": "newly" }
```

O `baseline` aceita `widely`, `newly`, `limited` ou um ano (`2024`). Cada guia passa a começar com uma nota dizendo ao agente quais fallbacks ele pode dispensar.

## Recursos experimentais

19 guias dependem de origin trials ou de recursos que ainda podem mudar. Eles ficam **bloqueados**: a ferramenta explica o motivo, e o agente usa uma solução padrão que funciona em todos os navegadores. Só uma pessoa pode liberar, no `.mwgrc`:

```json
{ "allowOriginTrials": true, "allowVolatileFeatures": true }
```

As ferramentas nunca gravam o `.mwgrc`. O `~/.mwgrc` só vale fora de um repositório.

## Atualizações

Os guias se atualizam junto com este pacote: atualizar o `seo-senior-mcp` traz a versão do Modern Web Guidance com que ele foi testado. O `web_guidance_list` mostra a versão embutida.

## Licença

O conteúdo dos guias é © Google e colaboradores, [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/); a biblioteca é Apache-2.0. Todo resultado do `web_guidance_get` leva a atribuição.
