<p align="center">
  <img
    src=".github/assets/form0-icon.svg"
    alt="form0 icon"
    width="100"
  />
</p>

<h1 align="center">form0-docs-zudoku</h1>

<p align="center">
  Multilingual documentation for the form0 open-source ecosystem.
</p>

<p align="center">
  <a href="https://github.com/paqu-io/form0-docs-zudoku/actions/workflows/deploy-docs.yml"><img alt="CI" src="https://github.com/paqu-io/form0-docs-zudoku/actions/workflows/deploy-docs.yml/badge.svg"></a>
  <a href="https://docs.form0.dev"><img alt="Documentation" src="https://img.shields.io/badge/docs-docs.form0.dev-2563eb"></a>
  <a href="https://form0.dev"><img alt="Website" src="https://img.shields.io/badge/site-form0.dev-0f172a"></a>
  <a href="./LICENSE"><img alt="MIT License" src="https://img.shields.io/github/license/paqu-io/form0-docs-zudoku"></a>
</p>

> [!NOTE]
> form0 is in active development and is available to use today. Its schema format and core
> concepts are stable in practice, but releases before 1.0 may include breaking changes. Pin your
> versions and review the release notes when upgrading. A formally stable release is coming.

This repository contains the multilingual documentation published at
[docs.form0.dev](https://docs.form0.dev). It covers the form0 CLI, Core engine, framework bindings,
connectors, and starter applications.

The site is built with [Zudoku](https://zudoku.dev) and is available in English, Spanish, French,
and Italian. The recommended entry point for creating and working with form0 projects is
[form0-cli](https://github.com/paqu-io/form0-cli).

## 🚀 Local development

```bash
git clone https://github.com/paqu-io/form0-docs-zudoku.git
cd form0-docs-zudoku
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Changes to documentation pages and site code
are reflected by the development server.

## Repository structure

- `pages/` contains the English documentation and the `es`, `fr`, and `it` translations.
- `src/navigation/` defines the shared navigation, localized labels, sections, and page badges.
- `src/locales/` contains interface translations used by the documentation site.
- `src/components/` and `src/plugins/` contain site behavior and presentation.
- `src/seo/` and `scripts/` generate and validate metadata, search, sitemap, and agent-readable
  artifacts.
- `public/` contains static assets served with the site.
- `tests/` covers navigation, localization, metadata, rendering, and generated output.

English pages are the structural reference for localized pages. When an English page changes, the
corresponding Spanish, French, and Italian pages must remain complete and structurally aligned.
Translation-only improvements may target a single locale.

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full content and localization conventions.

## Validation commands

| Command                       | Purpose                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------- |
| `npm run dev`                 | Generate page metadata and start the development server                                   |
| `npm run check`               | Run the complete formatting, localization, navigation, test, lint, build, and output gate |
| `npm run format`              | Format documentation and source files                                                     |
| `npm run i18n:validate`       | Validate locale namespaces, keys, and placeholders                                        |
| `npm run navigation:validate` | Validate the navigation source of truth                                                   |
| `npm run pages:validate`      | Validate English and localized page parity                                                |
| `npm test`                    | Run the Node.js test suite                                                                |
| `npm run build`               | Build the production site and agent-readable artifacts                                    |
| `npm run preview`             | Preview an existing production build                                                      |

## ✅ Requirements

- Node.js 24
- npm 10 or later

## 📚 Documentation

- [Quickstart](https://docs.form0.dev/getting-started/quickstart)
- [CLI documentation](https://docs.form0.dev/cli/overview)
- [Core documentation](https://docs.form0.dev/core/overview)
- [Full documentation](https://docs.form0.dev)

## Deployment

Pull requests run the complete documentation quality gate. Changes merged into `main` are built
once, and the checked artifact is deployed to [docs.form0.dev](https://docs.form0.dev) through the
protected production environment.

Deployment credentials are stored as GitHub Actions secrets and are not required for local
development or external contributions.

### Nginx redirect maps

The manually installed Hetzner config is generated as two files outside `dist/`:

- [deploy/nginx/docs.form0.dev.conf](deploy/nginx/docs.form0.dev.conf) → `/etc/nginx/sites-available/docs.form0.dev`
- [deploy/nginx/form0-docs-redirects.map](deploy/nginx/form0-docs-redirects.map) → `/etc/nginx/maps/form0-docs-redirects.map`

```bash
npm run nginx:generate
npm run nginx:check
```

Both the Zudoku config and Nginx generator import `src/navigation/redirects.js`.
The nine existing redirects are unchanged; their legacy HTML and Markdown aliases
use one general server-side 301 handler instead of relying on JavaScript redirect
pages. The homepage keeps a separate artifact-existence guard. Query strings and
case-sensitive path matching are preserved. `npm run check` rejects stale generated
files. Alias changes require regenerating and manually reinstalling the map;
normal site deployments never install Nginx files.

The target is the existing shared Nginx 1.31.10/OpenSSL 3.5.5 host. This candidate
reuses its Markdown maps, rate-limit zones, hardening snippet and response-security
snippet unchanged. Form0 has its own `form0_docs_redirect_uri` map variable, key
route and existing certificate paths, so it can coexist with Reform. No certificate
request or TLS-group change is needed. The response-security snippet uses
`add_header_inherit merge` (Nginx 1.29.3+).

Back up the current form0-docs vhost outside the webroot. Create `/etc/nginx/maps`
with mode 0755 if needed, install the **map first**, then replace only the form0-docs
vhost. Keep the existing `sites-enabled` symlink. Never copy either config file into
the public `/var/www/docs.form0.dev` tree. Run `sudo nginx -t` before reloading.

The config preserves the generated `404.md` response, negotiates Markdown only
when a real sibling exists, explicitly serves the IndexNow key as `text/plain`,
revalidates Pagefind entry files and keeps hashed assets immutable. There is no SPA
fallback and no change to page-level noindex or sitemap policy.

After installation:

1. Check `sudo nginx -t`, reload Nginx, and request `/healthz`; expect 200 and `ok`.
2. Request `/cli/ai-authoring`; expect 301 to `/cli/ai-authoring/overview`.
3. Request that alias with `Accept: text/markdown`; expect its `.md` destination.
4. Check one localized alias and a query string; both must be preserved.
5. Request Quickstart as HTML and Markdown; expect 200 and the correct representation.
6. Request a missing page as HTML and Markdown; expect real 404 responses, noindex, and the generated Markdown error text.
7. Run `npm run indexnow:verify`; expect the existing public key and `text/plain`.
8. Check Pagefind, language/theme controls, footer links and security headers in a browser.
9. Recheck Reform's health/redirects, because both vhosts share the same Nginx process.

This is a server-routing improvement, not a reason to resubmit all docs to IndexNow.
Promote repository changes through the normal `development` → `main` process; the
checked website content is unchanged by moving the redirect array into its module.

## 🔒 Security

Do not report suspected vulnerabilities through public issues. See [SECURITY.md](./SECURITY.md) for
private reporting instructions and the documentation repository's security scope.

## 🔗 Related repositories

- [form0-cli](https://github.com/paqu-io/form0-cli) — project creation and development workflow
- [form0-core](https://github.com/paqu-io/form0-core) — schema-driven form engine
- [form0-react](https://github.com/paqu-io/form0-react) — React bindings
- [form0-react-native](https://github.com/paqu-io/form0-react-native) — React Native bindings
- [form0-connector-pg](https://github.com/paqu-io/form0-connector-pg) — PostgreSQL connector
- [form0-connector-sqlite](https://github.com/paqu-io/form0-connector-sqlite) — SQLite connector

## 🤝 Support and contributing

See [SUPPORT.md](https://github.com/paqu-io/form0-docs-zudoku/blob/main/SUPPORT.md) for help and
[CONTRIBUTING.md](https://github.com/paqu-io/form0-docs-zudoku/blob/main/CONTRIBUTING.md) to
contribute documentation corrections, translations, examples, and site improvements.

## 📄 License

[MIT](./LICENSE)

## IndexNow

`npm run build` generates a checked semantic publication manifest outside the webroot.
Only indexable canonical HTML URLs in this site's generated sitemap participate; private,
untranslated/noindex pages, assets, previews and playground are excluded. Public API
**documentation** pages remain eligible on docs hosts, not private API endpoints.

- `npm run test:indexnow`: isolated notification/state regression tests (no real submissions).
- `npm run indexnow:plan`: read-only comparison of the built manifest against production.
- `npm run indexnow:verify`: read-only public key check **after deployment**.

The production main workflow captures the live baseline before rsync, persists a durable
outbox, then verifies the public key and changed pages before notifying IndexNow. Unchanged
pages are not bulk-submitted. HTTP 200 is receipt, not an indexing guarantee; HTTP 202 and
failed requests retain pending work. Notification failure never rolls back the deployed site.
The existing workflow trigger and quality/production audit gates are unchanged. Full-tree
security advisories are also reported, informationally; dev dependencies may still affect
browser bundles or the build and need review rather than being assumed unreachable.

Each host has its own public key (`public/1b4c96ff2ee0f6523d0b94fda96f909c.txt`) and SSH ledger:
`~/.local/state/form0-docs-zudoku/indexnow/state.json`, outside `/var/www/docs.form0.dev`.
The deployment account needs normal SSH read/write access to that private directory using
the existing DEPLOY_HOST/PORT/USER/SSH_KEY settings. No new API secret is required. The SSH
connection timeout is bounded at 90 seconds; diagnostic categories redact remote output.
Do not loosen deployment-key restrictions blindly if preparation fails.

After deploying, review **Prepare durable IndexNow publication state** and **Verify publication
and notify IndexNow** in GitHub Actions. If needed, run **Retry docs.form0.dev IndexNow notifications**
from main, which shares the deploy concurrency lock and does not redeploy. Recovery state
artifacts last 90 days; never publish them into the webroot or delete the authoritative ledger.

The first docs baseline reads the existing sitemap pages at no more than two GETs per
second, so a large docs site can take several minutes. Rate-limit and transient gateway
responses get bounded retries honoring Retry-After; an unverified baseline fails closed.

See [INDEXNOW_DEPLOYMENT.md](INDEXNOW_DEPLOYMENT.md) for the dated check results,
current security audit results, Zudoku upgrade review and the release walkthrough.
