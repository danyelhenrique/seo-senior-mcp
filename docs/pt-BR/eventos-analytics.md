# Eventos de analytics no seu código

[English](../en/analytics-events.md) · [Índice](README.md)

Acionadores de clique no Tag Manager quebram a cada redesign. Em vez disso, este pacote grava uma camada de analytics pequena e tipada no seu projeto. Seu código chama `track("sign_up", { method: "google" })` onde a ação é confirmada, e o Tag Manager só repassa os eventos.

## O fluxo

1. **Planejar:** o `events_plan` lista os eventos para o tipo do seu site (loja, blog, SaaS…), a partir dos eventos recomendados do GA4, com parâmetros, eventos-chave e equivalentes no Meta e no TikTok.
2. **Gerar:** o `events_scaffold` (simulação, depois `confirm: true`) grava uma pasta no seu projeto, com o adaptador do seu framework.
3. **Ligar:** o agente coloca o adaptador no layout e as chamadas de `track()` onde cada ação acontece.
4. **Auditar:** o `events_audit` mostra quais eventos são disparados (arquivo:linha), quais faltam e onde colocar, e as chamadas soltas de `dataLayer`/`gtag`/`fbq` que deveriam passar pelo `track()`.
5. **Tag Manager:** o `gtm_sync_events` cria as variáveis, os acionadores e as tags do GA4 para esses eventos; o `gtm_publish` publica.
6. **GA4:** o `ga4_create_key_event` e o `ga4_create_custom_dimension` registram conversões e parâmetros.

## O que é gravado

Uma pasta, por exemplo `src/lib/analytics` no Next.js, `app/utils/analytics` no Nuxt 4, `assets/js/analytics` num tema WordPress:

| Arquivo | |
| --- | --- |
| `events` | Catálogo tipado dos eventos do site (nomes e parâmetros recomendados do GA4). É seu para editar. |
| `config` | Destinos, moeda, page views, debug. É seu para editar. |
| `track` | `track(nome, parâmetros)`: envia a todos os destinos, dispara um evento `analytics:track` no `window` e chama quem se registrou com `onTrack()`. Não faz nada no servidor (seguro com SSR). |
| `destinations` | `dataLayer` do GTM (parâmetros em `event_params`, e-commerce em `ecommerce`, os dois limpos antes de cada push para nenhum valor vazar entre eventos), `gtag` do GA4, Meta Pixel, TikTok Pixel, Microsoft UET e Clarity, cada um com os próprios nomes de eventos e parâmetros e um `event_id` comum para deduplicação. Um destino cujo script não está na página é ignorado. |
| `debug` | Um grupo recolhível por evento no console do navegador, com tabelas dos parâmetros, dos itens e do que cada destino fez. Ligado por padrão no localhost; em qualquer lugar com `?analytics_debug=1`. Confere os limites do GA4. |
| `autotrack` | `initAnalytics()`: page views na navegação do lado do cliente para qualquer roteador (History API), atributos `data-track`, `window.siteAnalytics` para templates de CMS. |
| adaptador | Componente `AnalyticsInit` (frameworks React), plugin `analytics.client` (Nuxt), `Analytics.astro`, ou `init.js` para tags de script. |

Ele nunca carrega scripts de terceiros: carregue o GTM ou os pixels como sempre (o `gtm_install_snippet` dá o código do GTM).

Os nomes de parâmetros do Microsoft UET e do TikTok seguem as páginas públicas de ajuda deles. Confira no depurador de cada ferramenta (UET Tag Helper, TikTok Pixel Helper) antes de usar para otimizar anúncios.

## Stacks suportadas

Next.js, Nuxt, SvelteKit, Astro, Remix, React Router, TanStack Start, Gatsby, Angular, Qwik, SolidStart, SPAs em Vue/React/Svelte, temas WordPress, temas Shopify, Laravel, Django, Rails, Hugo, Jekyll e HTML puro. O `project_scan` diz o que ele detectou.
