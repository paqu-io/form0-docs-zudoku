# IndexNow deployment checks

Local validation snapshot: **2026-12-09**. Counts are npm package-level findings, not unique CVEs.

## Scope and verification

Host: `https://docs.form0.dev`. Prepared on branch `experiment/building-plan-model`; nothing was pushed,
deployed or submitted to a real IndexNow endpoint. Promote the intended source history
through the normal main-branch process; existing feature-branch changes are not automatically
approved for release by these checks.

Full `npm run check` passed after the Zudoku 0.94.1 upgrade: formatting, four-locale
i18n/navigation/page parity, **26** docs/toolchain tests, **22** IndexNow tests,
lint, production build and artifact validation. A clean `npm ci --no-audit --no-fund`
install passed from the refreshed lockfile. These are local executions of the GitHub
quality commands; the GitHub-hosted PR run is still pending.

IndexNow regression tests: **22 passed**, including state durability, interruption recovery,
202 retention, wrong-key/stale-page rejection, nested/flat prerenders, body JSON-LD,
noindex policy, code-highlight stability and bounded verification retries. Checked manifests
include only the generated sitemap's canonical/indexable pages. YAML parsing, deployment step ordering and shared retry/deploy concurrency
groups were validated locally.

## Security snapshot

Refreshed on **2026-12-09** after upgrading Zudoku from **0.86.0 to 0.94.1**.

| Audit                   | Total | High | Critical |
| ----------------------- | ----: | ---: | -------: |
| Production dependencies |     0 |    0 |        0 |
| Full dependency tree    |     0 |    0 |        0 |

The previous full-tree audit had eight package findings (four high and four moderate).
The newer framework supplies patched Hono, Glob, Zod and other build dependencies,
and replaces the older TOML parsing chain. Eight obsolete root override entries were
removed. The only remaining override is scoped to `@tailwindcss/typography`:
`postcss-selector-parser` **6.1.5**, a same-major patch for its pinned 6.0.10 dependency.
See the [selector-parser advisory](https://github.com/advisories/GHSA-rj75-hqrm-r3gf).

The existing GitHub workflow policy is unchanged: the production audit gate is blocking
and the full-tree audit is informational. Both currently pass locally. Refresh before
release with `npm run security:audit:prod` and `npm run security:audit:all`.

## Zudoku upgrade compatibility review

The stable npm release is pinned exactly to 0.94.1. Available upstream release notes
from 0.87 through 0.94.0 and the published 0.94.1 package metadata/source were reviewed,
including the [0.89 changes](https://github.com/zuplo/zudoku/releases/tag/v0.89.0),
[0.91 routing/Markdown changes](https://github.com/zuplo/zudoku/releases/tag/v0.91.0),
and [0.94 changes](https://github.com/zuplo/zudoku/releases/tag/v0.94.0).

| Area                          | Outcome                                                                                                                                                                                                                                                                                                                 |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node requirements             | New minimum is 22.22.0; the existing local/CI Node 24.22.1 satisfies it.                                                                                                                                                                                                                                                |
| Navigation/config schema      | Already uses the current navigation/plugins API; no config migration needed. Stricter route/redirect checks pass.                                                                                                                                                                                                       |
| MDX/frontmatter and discovery | Real YAML/TOML metadata-export and glob-discovery compatibility tests pass, alongside existing YAML/CLI/GraphQL tests. All 536 current pages use YAML.                                                                                                                                                                  |
| Native dependency updates     | Vite, GraphQL Yoga, Zod and the new frontmatter chain build and validate without broad version overrides.                                                                                                                                                                                                               |
| Published routes/content      | All 536 canonical page fingerprints match the pre-upgrade build exactly: zero added, changed or removed URLs due to this upgrade.                                                                                                                                                                                       |
| Mobile drawer integration     | Browser testing found that the custom close action's synthetic overlay click no longer dismissed the upgraded Radix drawer. It now invokes the drawer's Escape dismissal path, preserving controlled state and focus restoration. The close button and section-link navigation were retested with real pointer clicks.  |
| Browser acceptance            | 32 combinations of four locales, four viewport widths (390/768/1280/1440), and light/dark themes passed, including footer geometry. Separate desktop/mobile pointer journeys passed for language changes, section navigation, Pagefind search, cookies and post-quantum tooltips; no browser page errors were observed. |

No documentation content, SEO policy or product choices were changed for the upgrade.
The browser checks are local acceptance checks, not an additional GitHub workflow gate.

For manual acceptance after deployment:

1. Open the quickstart on a mobile-width viewport and open the navigation menu.
2. Switch themes and close the menu with its close button; expect it to dismiss.
3. Reopen the menu and choose French; expect the French quickstart and translated UI.
4. Open the menu and choose Guides; expect the localized guide and a dismissed drawer.
5. Open Search and search for `validation`; expect results from the built Pagefind index.
6. Open Manage cookies in the footer; expect the preferences dialog.
7. Hover or keyboard-focus the footer post-quantum link; expect its existing tooltip.

## Map-based Nginx parity update

The preceding upgrade sections describe the earlier implementation checkpoint.
The user subsequently deployed form0 docs; the initial notification retry
[run 48353016846](https://github.com/paqu-io/form0-docs-zudoku/actions/runs/48353016846)
recorded HTTP 200 and zero pending URLs for 536 canonical pages.

The new candidate on `development` uses the same map-based pattern as Reform,
without changing either live vhost. Files and installation order are documented in
the README. The nine existing redirect definitions now live in
`src/navigation/redirects.js`, shared by Zudoku and the Nginx generator. HTML/Markdown
legacy aliases become real 301s through one handler; the homepage keeps its separate
guard. The dedicated map name/file and existing form0 certificate/key routes avoid
cross-site collisions. Shared TLS/header/hardening configuration is not modified.
Unlike Reform, this build already owns a generated `404.md`, which remains authoritative.

Local acceptance: **29 documentation/toolchain/redirect tests**, **22 IndexNow
tests**, complete quality/build validation and **1,123 Nginx HTTP requests**, including
both representations of all 536 canonical pages, all nine redirects and their
Markdown variants, query strings, case sensitivity, MIME, key bytes, real error
responses and inherited security headers. Reform's **252** request checks also pass
with both vhosts loaded into the same isolated Nginx 1.31.10 process. No production
TLS keys were used; the routing fixture removes SSL directives and uses unprivileged
ports. The real server still needs `nginx -t` and post-reload HTTPS checks.

All **536 canonical page fingerprints are unchanged**. No website deployment,
certificate issuance, live config edit or real IndexNow notification is performed
by these local checks. Do not bulk-resubmit unchanged URLs for this routing update.

## Publication and rollout

The initial fast crawl was HTTP 429 rate-limited. The paced implementation subsequently
verified all **528** then-live canonical pages successfully, without submissions. The implementation now paces real docs GETs at two per second and honors bounded Retry-After responses. The first production baseline can take several minutes; verify preparation succeeds before considering notification setup complete.

1. Review the security findings and any failing deployment gates above.
2. Promote/push this host's intended changes to main through the existing workflow.
3. In GitHub Actions, open `.github/workflows/deploy-docs.yml` and require the
   quality/build/production audit gates to pass. The existing deployment trigger is unchanged.
4. Inspect **Prepare durable IndexNow publication state**. It captures the previous
   publication and checked candidate before rsync; never delete its private SSH ledger
   as a way to force a resubmission.
5. After the site deploys, run `npm run indexnow:verify` locally and inspect
   **Verify publication and notify IndexNow** in the deployment run. No changed/pending
   URLs means no request; HTTP 200 means receipt, not guaranteed indexing.
6. For a notification-only failure, use **Retry docs.form0.dev IndexNow notifications**
   from main after fixing its cause. Pending URLs and interrupted candidates are retained;
   a retry verifies live publication before acknowledgement. An unprepared deployment
   may need another production deployment rather than a retry with no saved state.

Each host's key and state are independent. See [README.md](README.md#indexnow) for the
public key, private state path, commands and recovery artifact details. Playground remains
excluded because it is intentionally noindex. No Bing-dashboard refresh or bulk resubmission
is required merely because there are no changed URLs.
