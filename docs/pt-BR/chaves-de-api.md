# Chaves de API (opcionais)

[English](../en/api-keys.md) · [Índice](README.md)

Nenhuma é obrigatória. Cada uma libera mais cota ou outro buscador. Todas são de graça.

## PageSpeed Insights e Chrome UX Report

Sem chave, o `seo_pagespeed` divide uma cota anônima pequena e pode falhar com HTTP 429. O `crux_history` precisa de chave.

1. No seu projeto do Google Cloud, ative a [PageSpeed Insights API](https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com) e a [Chrome UX Report API](https://console.cloud.google.com/apis/library/chromeuxreport.googleapis.com).
2. Abra [**APIs & Services → Credentials**](https://console.cloud.google.com/apis/credentials) → **Create credentials → API key**.
3. Abra a chave nova. Em **API restrictions** (nos consoles mais novos: **APIs that can be accessed using this key**), abra **Select API restrictions**, marque **PageSpeed Insights API** e **Chrome UX Report API**, clique em **OK** e depois em **Save**. A lista só mostra as APIs ativadas no projeto (passo 1). Deixe **Application restrictions** em *None*: as chamadas saem da sua máquina ou do CI, não de um site.
4. Defina a chave como `PAGESPEED_API_KEY`. O `crux_history` usa `CRUX_API_KEY` se você definir uma, senão usa esta.

<!-- screenshot: gcp-api-key-restrict.png | Página Edit API key com a lista Select API restrictions aberta e a Chrome UX Report API marcada -->
![Página Edit API key com a lista Select API restrictions aberta e a Chrome UX Report API marcada](../images/gcp-api-key-restrict.png)

## Bing Webmaster Tools

O índice do Bing também alimenta o Copilot e outras buscas com IA. As ferramentas `bing_*` leem as suas consultas no Bing e enviam URLs.

1. Entre no [Bing Webmaster Tools](https://www.bing.com/webmasters) e adicione o seu site (dá para importar do Search Console).
2. Clique em **Settings** (engrenagem, canto superior direito) → **API access**. Na primeira vez, aceite os termos.
3. Clique em **API Key → Generate API Key**. É uma chave por usuário.
4. Defina-a como `BING_WEBMASTER_API_KEY`.

<!-- screenshot: bing-api-access.png | Painel Settings do Bing Webmaster Tools com API access em destaque -->
![Painel Settings do Bing Webmaster Tools com API access em destaque](../images/bing-api-access.png)

## IndexNow

O IndexNow avisa Bing, Yandex, Seznam, Naver e outros que uma URL mudou, para que a rastreiem logo. O Google não usa IndexNow.

1. Peça ao agente para rodar `indexnow_setup` para o seu site. Ele devolve uma chave e o arquivo da chave a publicar, por exemplo `public/<chave>.txt` no Next.js.
2. Adicione o arquivo ao site e faça o deploy. Confira se `https://seu-site/<chave>.txt` devolve a chave.
3. Defina `INDEXNOW_KEY` para o `indexnow_submit` usá-la por padrão.

Daí em diante, o `indexnow_submit` (com simulação antes) avisa os buscadores sobre URLs novas ou alteradas.
