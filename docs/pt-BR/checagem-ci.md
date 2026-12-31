# Checagem no CI

[English](../en/ci-check.md) · [Índice](README.md)

O `seo-senior-mcp check` confere o site no ar depois de um deploy e sai com código 1 quando o SEO quebrou. Não precisa de acesso ao Google.

## O que reprova a checagem

- uma página que não abre, ou que responde com erro HTTP (4xx/5xx)
- `noindex` (meta robots ou `X-Robots-Tag`)
- falta de `<title>` ou de canonical
- dados estruturados inválidos, ou JSON-LD sem uma propriedade que o Google exige
- soft 404 (uma página de "não encontrado" respondendo 200)
- sitemap vazio ou fora do ar

Com uma **linha de base** (baseline), ela também reprova quando um canonical muda, uma página indexável vira `noindex`, ou somem links hreflang ou tipos de dados estruturados. Os demais avisos de página (resposta lenta, títulos longos…) aparecem sem reprovar.

## Comandos

```sh
# Confere as URLs de um sitemap (limite padrão: 50)
npx -y seo-senior-mcp check --sitemap https://exemplo.com.br/sitemap.xml --limit 500

# Confere URLs específicas
npx -y seo-senior-mcp check https://exemplo.com.br/ https://exemplo.com.br/precos

# Salva uma linha de base uma vez e faz commit dela
npx -y seo-senior-mcp check --sitemap https://exemplo.com.br/sitemap.xml --write-baseline seo-baseline.json

# Compara com a linha de base depois de cada deploy
npx -y seo-senior-mcp check --sitemap https://exemplo.com.br/sitemap.xml --baseline seo-baseline.json

# Saída em JSON
npx -y seo-senior-mcp check --sitemap https://exemplo.com.br/sitemap.xml --json
```

Quando o sitemap tem mais URLs que o `--limit`, a checagem avisa que só as primeiras foram conferidas.

## GitHub Actions

Depois do job de deploy:

```yaml
seo:
  runs-on: ubuntu-latest
  needs: deploy
  steps:
    - uses: actions/checkout@v4   # só necessário com --baseline
    - uses: actions/setup-node@v4
      with:
        node-version: 22
    - run: npx -y seo-senior-mcp check --sitemap https://exemplo.com.br/sitemap.xml --limit 500 --baseline seo-baseline.json
```

Se o deploy acontece sozinho na hospedagem (Vercel, Netlify, Coolify…), rode a checagem num horário fixo e depois que o workflow de deploy terminar:

```yaml
on:
  schedule:
    - cron: "30 9 * * *"
  workflow_run:
    workflows: [deploy]
    types: [completed]
```

Dê alguns minutos para a versão nova entrar no ar antes de conferir (um primeiro passo com `sleep 300` resolve).

## Pelo agente

O `seo_ci_check` roda a mesma checagem pelo seu cliente MCP, por exemplo logo depois de um deploy.
