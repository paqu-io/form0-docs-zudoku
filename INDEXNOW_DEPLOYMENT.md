# IndexNow deployment checks

Local validation snapshot: **2026-12-09**. Counts are npm package-level findings, not unique CVEs.

## Scope and verification

Host: `https://docs.form0.dev`. Prepared on branch `experiment/building-plan-model`; nothing was pushed,
deployed or submitted to a real IndexNow endpoint. Promote the intended source history
through the normal main-branch process; existing feature-branch changes are not automatically
approved for release by these checks.

Full `npm run check` passed (including build, IndexNow tests and artifact validation).

IndexNow regression tests: **22 passed**, including state durability, interruption recovery,
202 retention, wrong-key/stale-page rejection, nested/flat prerenders, body JSON-LD,
noindex policy, code-highlight stability and bounded verification retries. Checked manifests
include only the generated sitemap's canonical/indexable pages. An isolated `npm ci --ignore-scripts --no-audit --no-fund` also passed with the
committed dependency inputs. YAML parsing, deployment
step ordering and shared retry/deploy concurrency groups were validated locally.

## Security snapshot

| Audit                   | Total | High | Critical |
| ----------------------- | ----: | ---: | -------: |
| Production dependencies |     0 |    0 |        0 |
| Full dependency tree    |     8 |    4 |        0 |

Landings use aligned React Router 7.18.5; docs use an 8.5.1 override within their existing major. All four pin cross-spawn 7.1.1. Docs pin piscina 5.3.2; form0 docs also patch their existing GraphQL Tools override to 12.0.2. No framework major upgrade or forced audit fix was applied.

The production audit gate remains blocking. The full-tree audit is visible but informational,
not an all-clear security result. A dev dependency can affect the browser bundle or build
execution: do not assume these findings are unreachable. Remaining high findings need
separate reachability/patch review; transitive parent findings can share the same cause.

| Remaining package      | Severity | Reported affected range |
| ---------------------- | -------- | ----------------------- |
| remark-mdx-frontmatter | high     | <=5.2.0                 |
| toml                   | high     | <=5.0.0                 |
| zod                    | high     | <4.6.6                  |
| zudoku                 | high     | <=0.94.0                |

Refresh before release with `npm run security:audit:prod` and
`npm run security:audit:all`; npm advisories can change after this snapshot.
Full audit output links the individual upstream advisories and dependency paths.

## Publication and rollout

The initial fast crawl was HTTP 429 rate-limited. The paced implementation subsequently
verified all **528** current live canonical pages successfully, without submissions. The implementation now paces real docs GETs at two per second and honors bounded Retry-After responses. The first production baseline can take several minutes; verify preparation succeeds before considering notification setup complete.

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
