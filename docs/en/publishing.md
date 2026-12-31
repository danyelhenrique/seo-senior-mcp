# Publishing (maintainers)

[Português](../pt-BR/publicacao.md) · [Docs index](README.md)

Releases go to npm from GitHub Actions with **trusted publishing**: npm trusts this repository's workflow through OIDC, so no npm token is stored anywhere, and each version gets a provenance statement linking it to the commit that built it.

## One-time setup

npm configures trusted publishing in the package's settings, so the package must exist first.

1. **First publish, by hand.** On your machine, from a clean checkout of `main`:

   ```sh
   npm login            # opens the browser; use an account with 2FA
   npm run build
   npm publish --access public
   ```

2. **Connect the repository.** On [npmjs.com](https://www.npmjs.com/), open **seo-senior-mcp → Settings → Trusted publishing → GitHub Actions** and fill in:

   | Field | Value |
   | --- | --- |
   | Organization or user | `danyelhenrique` |
   | Repository | `seo-senior-mcp` |
   | Workflow filename | `publish.yml` |
   | Environment name | (empty) |
   | Allowed actions | tick **npm publish** |

   <!-- screenshot: npm-trusted-publisher.png | npm package settings with the Trusted publishing form filled for GitHub Actions -->

   npm does not validate this form; mistakes show up only when the workflow publishes. The `repository.url` in `package.json` must match the GitHub repository exactly.

3. **Lock tokens out (recommended).** In the same settings page, under **Publishing access**, choose to require two-factor authentication and disallow tokens. Trusted publishing keeps working.

## Each release

1. Update `CHANGELOG.md`.
2. Bump the version and create the tag:

   ```sh
   npm version patch    # or minor / major; creates the commit and the vX.Y.Z tag
   git push --follow-tags
   ```

3. The `publish` workflow checks that the tag matches `package.json`, type-checks, builds and publishes.
4. Create a GitHub release from the tag (**Releases → Draft a new release**, "Generate release notes").

Versioning follows [SemVer](https://semver.org/): a removed or renamed tool or argument is a major change; a new tool is minor; fixes are patches.
