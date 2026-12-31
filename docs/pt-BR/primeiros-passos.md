# Primeiros passos

[English](../en/getting-started.md) · [Índice](README.md)

Esta página leva você do zero à primeira auditoria em uns cinco minutos. O acesso ao Google (Search Console, GA4, Tag Manager) é um passo separado e opcional: [Acesso ao Google](acesso-google.md).

## 1. O que você precisa

- **Node.js 22 ou mais novo.** Confira com `node --version`. Se precisar, baixe em [nodejs.org](https://nodejs.org/).
- **Um cliente MCP:** Claude Code, Claude Desktop, Cursor, VS Code (modo agente do Copilot), Windsurf ou qualquer cliente que rode servidores MCP via stdio.

Só isso: o pacote já traz tudo o que precisa, inclusive a biblioteca de guias de web.

## 2. Adicione o servidor ao seu cliente

Nesta documentação o servidor se chama `seo`. Você pode usar outro nome.

### Claude Code

```sh
claude mcp add seo -- npx -y seo-senior-mcp
```

Com acesso ao Google e chave do PageSpeed (veja [Acesso ao Google](acesso-google.md)):

```sh
claude mcp add seo \
  -e SEO_MCP_OAUTH_CLIENT_ID=xxxx.apps.googleusercontent.com \
  -e SEO_MCP_OAUTH_CLIENT_SECRET=xxxx \
  -e PAGESPEED_API_KEY=xxxx \
  -- npx -y seo-senior-mcp
```

Use `--scope project` para compartilhar o servidor com o time por um arquivo `.mcp.json` no repositório. Não coloque segredos nesse arquivo: deixe-os no ambiente de cada pessoa.

Confira com `/mcp` dentro do Claude Code: o `seo` deve aparecer como conectado.

<!-- screenshot: claude-code-mcp-list.png | Lista do /mcp no Claude Code com o servidor seo conectado -->

### Claude Desktop

Abra **Settings → Developer → Edit Config**. Isso abre o `claude_desktop_config.json`:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "seo": {
      "command": "npx",
      "args": ["-y", "seo-senior-mcp"],
      "env": {
        "SEO_MCP_OAUTH_CLIENT_ID": "xxxx.apps.googleusercontent.com",
        "SEO_MCP_OAUTH_CLIENT_SECRET": "xxxx",
        "PAGESPEED_API_KEY": "xxxx"
      }
    }
  }
}
```

Reinicie o Claude Desktop. O bloco `env` é opcional: sem ele, as ferramentas de auditoria continuam funcionando.

### Cursor

**Settings → MCP → Add new MCP server**, ou edite `~/.cursor/mcp.json` (todos os projetos) ou `.cursor/mcp.json` (um projeto) com o mesmo bloco `mcpServers` do Claude Desktop.

### VS Code (modo agente)

Crie `.vscode/mcp.json`:

```json
{
  "servers": {
    "seo": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "seo-senior-mcp"]
    }
  }
}
```

### Outros clientes

Comando `npx`, argumentos `-y seo-senior-mcp`, transporte stdio. As variáveis de ambiente estão em [Configuração](configuracao.md).

## 3. Primeiros pedidos

As ferramentas de auditoria não precisam de login. Experimente:

- *"Use o prompt senior_seo em https://exemplo.com.br"*: o fluxo completo (linha de base, diagnóstico, plano priorizado).
- *"Audite https://exemplo.com.br com seo_audit_site, limite 50, e liste os 5 principais problemas."*
- *"Rode seo_pagespeed na minha home e depois use web_guidance_for_findings no que falhou."*
- *"O que o seo_ai_readiness diz do meu site?"*

No Claude Code também dá para rodar o prompt direto: `/mcp__seo__senior_seo https://exemplo.com.br`.

## 4. Próximos passos

| Quero… | Leia |
| --- | --- |
| Ver dados do Search Console, GA4 e Tag Manager | [Acesso ao Google](acesso-google.md) |
| Aumentar a cota do PageSpeed, usar Bing ou IndexNow | [Chaves de API](chaves-de-api.md) |
| Barrar deploys que quebram o SEO | [Checagem no CI](checagem-ci.md) |
| Corrigir performance com o código moderno certo | [Guias de web](guias-web.md) |
| Colocar eventos de analytics tipados no meu site | [Eventos de analytics](eventos-analytics.md) |
| Ver todas as ferramentas | [Ferramentas](ferramentas.md) |
| Resolver um problema | [Solução de problemas](solucao-de-problemas.md) |
