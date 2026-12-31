# Arquitetura e desenvolvimento

[English](../en/architecture.md) · [Índice](README.md)

## Organização

```
src/
  core/      configuração, ambiente, login e cliente HTTP do Google
  domains/   a lógica de SEO, sem saber que existe MCP (o CLI e o CI reaproveitam)
    audit/     auditoria de página e de site, robots, dados estruturados, perfil do site, busca por IA, PageSpeed
    google/    Search Console, GA4, Tag Manager, indexação (IndexNow, Bing)
    content/   otimização de página, ideias de palavras-chave, links internos
    monitor/   snapshots, checagem de CI, histórico do CrUX
    events/    eventos de analytics: catálogo, plano, geração, auditoria
    guidance/  Modern Web Guidance (embutido)
  tools/     um arquivo por grupo de ferramentas: valida a entrada com zod e chama um domínio
  prompts/   o fluxo senior_seo
  server.ts  cria o servidor e registra cada grupo
  cli.ts     servidor, auth, check
  index.ts   exports da biblioteca
templates/   a camada de analytics gravada nos projetos dos usuários (TS), compilada em src/domains/events/templates.gen.ts
scripts/     gerador dos templates, ajudante das imagens da documentação
docs/        estes guias (en, pt-BR) e os prints
```

**Uma regra mantém tudo simples: as ferramentas não têm lógica, e os domínios nunca importam MCP.** Uma área nova ganha uma pasta em `domains/` e um arquivo em `tools/`, registrado no `server.ts`.

### Guias de web

O `domains/guidance/source.ts` é o único arquivo que conhece a estrutura do pacote `modern-web-guidance`. Se uma versão nova mudar algo, só ele muda. O `policy.ts` lê o `.mwgrc`, o `service.ts` é o que as ferramentas chamam, e o `seo-map.ts` liga os achados a buscas (não a ids de guias, para continuar funcionando quando os guias mudarem).

## Desenvolver

```sh
git clone https://github.com/danyelhenrique/seo-senior-mcp
cd seo-senior-mcp
npm install
npm run build          # gera os templates, confere os tipos e compila para dist/
npm run dev            # roda src/cli.ts com tsx
node dist/cli.js --help
```

Aponte seu cliente MCP para o build local para testar mudanças:

```sh
claude mcp add seo-dev -- node /caminho/absoluto/seo-senior-mcp/dist/cli.js
```

O `npm run typecheck` é o que o CI roda, no Node 22 e no 24.

## Convenções

- Nomes das ferramentas: `area_acao` em snake_case (`gsc_query`, `web_guidance_get`).
- As descrições são escritas para o agente: o que a ferramenta devolve, quando usar e "Dry run unless confirm=true" nas de escrita.
- Anotações: `readOnlyHint: true` nas de leitura; as de escrita recebem o argumento comum `confirm` e nunca agem sem ele.
- Erros voltam como texto legível pelo `run()` de `tools/shared.ts`, não como exceção.
- Nada de segredos no código, nos logs ou na saída das ferramentas.

## Prints da documentação

As telas são marcadas na documentação com uma linha de marcação:

```md
<!-- screenshot: gcp-auth-audience.png | Página Audience com o botão Publish app -->
```

Coloque a imagem em `docs/images/` com esse nome e rode `npm run docs:images`: ele insere a imagem logo abaixo de cada marcação, nos dois idiomas. A lista das telas está em [docs/images/README.md](../images/README.md).
