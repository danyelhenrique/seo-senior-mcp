# Referência das ferramentas

[English](../en/tools.md) · [Índice](README.md)

São 51 ferramentas e um prompt. A coluna **Precisa** diz o que cada uma exige: nada, acesso ao Google ([configurar](acesso-google.md)), uma chave de API ([configurar](chaves-de-api.md)) ou o caminho de um repositório na sua máquina. ✍️ marca as que alteram algo: elas fazem uma simulação, a menos que sejam chamadas com `confirm: true` depois que você aprova o plano.

## Prompt

| Prompt | O que faz |
| --- | --- |
| `senior_seo` | O fluxo completo de um SEO sênior para um site: linha de base, diagnóstico (indexação → demanda → experiência → rich results → arquitetura → conteúdo → busca por IA), plano priorizado, implementação com a sua aprovação e verificação. Argumentos: `site` e, opcional, `goal`. |

## Configuração e perfil

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `seo_auth_status` | Se o acesso ao Google está configurado, e como configurar. | |
| `seo_site_profile` | Tipo(s) do site (loja, blog, SaaS, portfólio, negócio local…), plataforma e framework, renderização no servidor ou no cliente, tags instaladas (GTM, GA4, Meta, TikTok, UET, Clarity, consentimento), dados estruturados esperados e um checklist para o tipo. | |
| `project_scan` | Lê o repositório do site: framework, SSR/SSG/SPA, TypeScript ou JavaScript, rastreadores já no código. | repositório |

## Auditoria

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `seo_audit_page` | Uma URL: status, título, descrição, canonical, robots, hreflang, headings, Open Graph, Twitter card, JSON-LD, imagens, links, contagem de palavras, soft 404, com problemas priorizados. | |
| `seo_audit_site` | Percorre o sitemap (até `limit` URLs) e soma checagens entre páginas: títulos e descrições duplicados, URLs não indexáveis ou com redirecionamento no sitemap, hreflang sem volta. | |
| `seo_robots` | robots.txt, sitemaps declarados, regras que bloqueiam tudo. | |
| `seo_pagespeed` | Core Web Vitals de usuários reais (CrUX) da página e da origem, notas do Lighthouse, maiores oportunidades, auditorias de SEO reprovadas. | chave recomendada |
| `seo_structured_data` | Valida o JSON-LD contra as propriedades obrigatórias e recomendadas do Google para cada tipo. | |

## Search Console

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `gsc_list_sites` | Propriedades que a sua conta acessa, com o nível de permissão. | Google |
| `gsc_query` | Dados de desempenho por consulta, página, país, dispositivo e data. | Google |
| `gsc_opportunities` | Consultas quase no topo, CTR baixo para a posição, canibalização, páginas perdendo cliques. | Google |
| `gsc_inspect_url` | Status no índice, canonical escolhido pelo Google, último rastreamento, rich results. | Google |
| `gsc_index_coverage` | Inspeciona as URLs do sitemap em lote, agrupadas por estado no índice e motivo. | Google |
| `gsc_sitemaps` | Sitemaps enviados e o status de cada um. | Google |
| `gsc_submit_sitemap` ✍️ | Envia um sitemap. | Google |

## GA4

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `ga4_list_properties` | Contas e propriedades. | Google |
| `ga4_data_streams` | Streams da web com o ID de medição `G-XXXX`. | Google |
| `ga4_report` | Qualquer relatório da Data API (dimensões, métricas, filtros). | Google |
| `ga4_organic_landing_pages` | Páginas de entrada orgânicas com engajamento e eventos-chave. | Google |
| `ga4_create_key_event` ✍️ | Marca um evento como evento-chave (conversão). | Google |
| `ga4_create_custom_dimension` ✍️ | Registra um parâmetro de evento como dimensão personalizada. | Google |

## Tag Manager

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `gtm_list_containers` | Contas e contêineres. | Google |
| `gtm_workspace` | Tags, acionadores e variáveis de um workspace. | Google |
| `gtm_install_snippet` | O código do GTM para `<head>` e `<body>`, para o agente colocar no seu projeto. | |
| `gtm_add_google_tag` ✍️ | Adiciona a tag do Google de um ID de medição do GA4 em todas as páginas. | Google |
| `gtm_add_ga4_event` ✍️ | Adiciona uma tag de evento do GA4 disparada por um acionador existente. | Google |
| `gtm_upsert` ✍️ | Cria ou atualiza qualquer tag, acionador ou variável. | Google |
| `gtm_recipe` ✍️ | Medição pronta: rolagem, cliques externos, downloads, formulários, cliques num texto. | Google |
| `gtm_consent_mode` ✍️ | Padrões do Consent Mode v2 por região, mais o código para o seu banner de cookies. | Google |
| `gtm_sync_events` ✍️ | Cria as variáveis, os acionadores e as tags do GA4 para os eventos que o seu código envia. | Google |
| `gtm_publish` ✍️ | Lista as mudanças pendentes, cria uma versão e publica. | Google |

## Indexação

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `indexnow_setup` | Gera uma chave do IndexNow e o arquivo que o site precisa servir. | |
| `indexnow_submit` ✍️ | Avisa Bing, Yandex e outros sobre URLs novas ou alteradas. | chave IndexNow |
| `bing_sites` | Seus sites no Bing Webmaster Tools. | chave Bing |
| `bing_query_stats` | Consultas no Bing com cliques, impressões e posição média. | chave Bing |
| `bing_submit_urls` ✍️ | Envia URLs ao Bing. | chave Bing |

## Conteúdo e links

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `seo_optimize_page` | Cruza as consultas que trazem impressões para a página com o título, a descrição, os headings e o texto; lista os termos que faltam. | Google para as consultas |
| `seo_keyword_ideas` | Ideias e perguntas do Autocomplete do Google; com o Search Console, separa temas já cobertos e lacunas. | |
| `seo_link_analysis` | Páginas órfãs e profundas, links quebrados ou com redirecionamento, sugestões de links internos. | |

## Busca por IA

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `seo_ai_readiness` | robots.txt por robô de IA (busca x treinamento), llms.txt, versões em Markdown, sinais de autor e data. | |

## Monitoramento

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `crux_history` | Até 40 semanas de LCP, INP e CLS de usuários reais. | chave |
| `seo_snapshot` ✍️ | Salva o estado de SEO do site (e os cliques do Search Console) em `~/.seo-senior-mcp/snapshots`. | |
| `seo_compare_snapshots` | Compara os dois últimos snapshots. | |
| `seo_ci_check` | Barreira de regressão para deploys (a mesma do comando `check`, veja [Checagem no CI](checagem-ci.md)). | |

## Eventos de analytics no seu código

Veja [Eventos de analytics](eventos-analytics.md).

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `events_plan` | Eventos para o tipo de site, a partir dos eventos recomendados do GA4: parâmetros, eventos-chave, equivalentes no Meta/TikTok, dimensões personalizadas. | |
| `events_scaffold` ✍️ | Grava a pasta de analytics tipada no seu projeto, com o adaptador do framework. | repositório |
| `events_audit` | Quais eventos o código dispara (arquivo:linha), quais faltam e onde colocar, chamadas soltas de `dataLayer`/`gtag`/`fbq`. | repositório |

## Guias de web

Veja [Guias de web](guias-web.md).

| Ferramenta | O que faz | Precisa |
| --- | --- | --- |
| `web_guidance_for_findings` | Liga Core Web Vitals, ids do Lighthouse e códigos da auditoria aos guias que corrigem cada um. | |
| `web_guidance_search` | Busca nos mais de 200 guias com uma descrição curta da tarefa. | |
| `web_guidance_get` | Lê até 5 guias completos (Markdown). | |
| `web_guidance_list` | Categorias, ou os guias de uma categoria. | |
