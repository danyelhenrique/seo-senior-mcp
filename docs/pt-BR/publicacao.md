# Publicação (mantenedores)

[English](../en/publishing.md) · [Índice](README.md)

As versões vão para o npm pelo GitHub Actions com **trusted publishing**: o npm confia no workflow deste repositório via OIDC, então nenhum token do npm fica guardado em lugar nenhum, e cada versão ganha um atestado de procedência (provenance) ligando-a ao commit que a gerou.

## Configuração única

O npm configura o trusted publishing nas configurações do pacote, então o pacote precisa existir antes.

1. **Primeira publicação, à mão.** Na sua máquina, num checkout limpo da `main`:

   ```sh
   npm login            # abre o navegador; use uma conta com 2FA
   npm run build
   npm publish --access public
   ```

2. **Ligue o repositório.** No [npmjs.com](https://www.npmjs.com/), abra **seo-senior-mcp → Settings → Trusted publishing → GitHub Actions** e preencha:

   | Campo | Valor |
   | --- | --- |
   | Organization or user | `danyelhenrique` |
   | Repository | `seo-senior-mcp` |
   | Workflow filename | `publish.yml` |
   | Environment name | (vazio) |
   | Allowed actions | marque **npm publish** |

   <!-- screenshot: npm-trusted-publisher.png | Configurações do pacote no npm com o formulário Trusted publishing preenchido para GitHub Actions -->

   O npm não valida esse formulário; erros só aparecem quando o workflow publica. O `repository.url` do `package.json` precisa bater exatamente com o repositório no GitHub.

3. **Bloqueie tokens (recomendado).** Na mesma página de configurações, em **Publishing access**, escolha exigir autenticação em dois fatores e não permitir tokens. O trusted publishing continua funcionando.

## A cada versão

1. Atualize o `CHANGELOG.md`.
2. Suba a versão e crie a tag:

   ```sh
   npm version patch    # ou minor / major; cria o commit e a tag vX.Y.Z
   git push --follow-tags
   ```

3. O workflow `publish` confere se a tag bate com o `package.json`, confere os tipos, compila e publica.
4. Crie uma release no GitHub a partir da tag (**Releases → Draft a new release**, "Generate release notes").

As versões seguem o [SemVer](https://semver.org/): remover ou renomear uma ferramenta ou um argumento é mudança major; ferramenta nova é minor; correções são patch.
