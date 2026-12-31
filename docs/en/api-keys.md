# API keys (optional)

[Português](../pt-BR/chaves-de-api.md) · [Docs index](README.md)

None of these are required. Each one unlocks more quota or another search engine. All are free.

## PageSpeed Insights and Chrome UX Report

Without a key, `seo_pagespeed` shares a small anonymous daily quota and may fail with HTTP 429. `crux_history` needs a key.

1. In your Google Cloud project, enable the [PageSpeed Insights API](https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com) and the [Chrome UX Report API](https://console.cloud.google.com/apis/library/chromeuxreport.googleapis.com).
2. Open [**APIs & Services → Credentials**](https://console.cloud.google.com/apis/credentials) → **Create credentials → API key**.
3. Open the new key. Under **API restrictions** (in newer consoles: **APIs that can be accessed using this key**), open **Select API restrictions**, tick **PageSpeed Insights API** and **Chrome UX Report API**, click **OK** and then **Save**. The list only shows APIs enabled in the project (step 1). Leave **Application restrictions** on *None*: the calls come from your machine or CI, not from a website.
4. Set it as `PAGESPEED_API_KEY`. `crux_history` uses `CRUX_API_KEY` if you set one, otherwise this key.

<!-- screenshot: gcp-api-key-restrict.png | Edit API key page with the Select API restrictions list open and Chrome UX Report API ticked -->
![Edit API key page with the Select API restrictions list open and Chrome UX Report API ticked](../images/gcp-api-key-restrict.png)

## Bing Webmaster Tools

Bing's index also feeds Copilot and other AI search products. The `bing_*` tools read your Bing search queries and submit URLs.

1. Sign in to [Bing Webmaster Tools](https://www.bing.com/webmasters) and add your site (you can import it from Search Console).
2. Click **Settings** (gear, top right) → **API access**. Accept the terms the first time.
3. Click **API Key → Generate API Key**. There is one key per user.
4. Set it as `BING_WEBMASTER_API_KEY`.

<!-- screenshot: bing-api-access.png | Bing Webmaster Tools Settings panel with API access highlighted -->
![Bing Webmaster Tools Settings panel with API access highlighted](../images/bing-api-access.png)

## IndexNow

IndexNow tells Bing, Yandex, Seznam, Naver and others that a URL changed, so they recrawl it quickly. Google does not use IndexNow.

1. Ask your agent to run `indexnow_setup` for your site. It returns a key and the key file to publish, for example `public/<key>.txt` in Next.js.
2. Add the file to your site and deploy. Check that `https://your-site/<key>.txt` returns the key.
3. Set `INDEXNOW_KEY` so `indexnow_submit` uses it by default.

After that, `indexnow_submit` (dry run first) notifies the engines about new or changed URLs.
