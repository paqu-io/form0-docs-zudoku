import assert from "node:assert/strict"
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import {
  getResponse,
  buildManifest,
  canonicalPageUrl,
  liveManifest,
  mapConcurrent,
  pageFingerprint,
} from "./indexnow/content.mjs"
import {
  SITE_ORIGIN,
  INDEXNOW_KEY,
  INDEXNOW_KEY_PATH,
  INDEXNOW_DOCUMENTATION,
  INDEXNOW_ALLOW_FIRST_PUBLICATION,
} from "./indexnow-config.mjs"

const url = `${SITE_ORIGIN}/guide`
const html = (body = "<h1>Guide</h1><p>Original instructions</p>", head = "") =>
  `<!doctype html><html><head><title>Guide</title><link rel="canonical" href="${url}">${head}</head><body><main>${body}</main></body></html>`

test("body JSON-LD is fingerprinted without evaluating executable scripts", async () => {
  const first = html('<h1>Guide</h1><script type="application/ld+json">{"name":"old"}</script>')
  const changed = first.replace('"old"', '"new"')
  assert.notEqual(await pageFingerprint(first, url), await pageFingerprint(changed, url))
  assert.equal(
    await pageFingerprint(first, url),
    await pageFingerprint(
      first.replace("</main>", '<script>throw new Error("never execute")</script></main>'),
      url,
    ),
  )
})

test("static manifests resolve flat and directory HTML, validate key, and reject noindex sitemap entries", async () => {
  const root = await mkdtemp(join(tmpdir(), "indexnow-port-build-"))
  try {
    await writeFile(join(root, INDEXNOW_KEY_PATH.slice(1)), `${INDEXNOW_KEY}\n`)
    await writeFile(join(root, "sitemap.xml"), `<urlset><url><loc>${url}</loc></url></urlset>`)
    await mkdir(join(root, "guide"))
    await writeFile(join(root, "guide/index.html"), html())
    const directory = await buildManifest(root)
    await writeFile(join(root, "guide.html"), html())
    assert.deepEqual(await buildManifest(root), directory)
    await writeFile(
      join(root, "guide.html"),
      html(undefined, '<meta name="robots" content="noindex">'),
    )
    await assert.rejects(buildManifest(root), /indexability/)
    await writeFile(join(root, INDEXNOW_KEY_PATH.slice(1)), "wrong-key\n")
    await assert.rejects(buildManifest(root), /key/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("only documentation hosts admit public API documentation routes", () => {
  if (INDEXNOW_DOCUMENTATION)
    assert.equal(canonicalPageUrl(`${SITE_ORIGIN}/api/reference`), `${SITE_ORIGIN}/api/reference`)
  else assert.throws(() => canonicalPageUrl(`${SITE_ORIGIN}/api/reference`))
})

test("docs fingerprints isolate article prose from mutable sidecar and edit chrome", async () => {
  if (!INDEXNOW_DOCUMENTATION) return
  const content = (sidebar) =>
    html(
      `<div><div class="prose typography"><h1>Guide</h1><p>Content</p></div><aside>${sidebar}</aside></div>`,
    )
  assert.equal(
    await pageFingerprint(content("Old TOC"), url),
    await pageFingerprint(content("New TOC"), url),
  )
  assert.notEqual(
    await pageFingerprint(content("TOC"), url),
    await pageFingerprint(content("TOC").replace("<p>Content", "<p>New content"), url),
  )
})

test("only an explicitly new host with both homepage and sitemap gone can baseline empty", async () => {
  const calls = []
  const gone = async (request) => {
    calls.push(String(request))
    return new Response("Not found", { status: 404 })
  }
  if (INDEXNOW_ALLOW_FIRST_PUBLICATION) {
    assert.deepEqual(await liveManifest(gone), { version: 1, origin: SITE_ORIGIN, pages: {} })
    assert.deepEqual(calls, [`${SITE_ORIGIN}/sitemap.xml`, `${SITE_ORIGIN}/`])
    await assert.rejects(
      liveManifest(
        async (request) =>
          new Response("", { status: String(request).endsWith("sitemap.xml") ? 404 : 200 }),
      ),
      /homepage/,
    )
  } else await assert.rejects(liveManifest(gone), /HTTP 200/)
  for (const status of [500, 403, 200])
    await assert.rejects(liveManifest(async () => new Response("broken", { status })))
})

test("live page reads are bounded and retain input order", async () => {
  let active = 0,
    maximum = 0
  const values = Array.from({ length: 25 }, (_, index) => index)
  const result = await mapConcurrent(values, async (value) => {
    active++
    maximum = Math.max(maximum, active)
    await new Promise((resolve) => setTimeout(resolve, (value % 3) + 1))
    active--
    return value * 2
  })
  assert.ok(maximum > 1 && maximum <= 6)
  assert.deepEqual(
    result,
    values.map((value) => value * 2),
  )
})

test("public verification reads honor bounded Retry-After without retrying permanent errors", async () => {
  const waits = []
  let calls = 0
  const options = { sleep: async (ms) => waits.push(ms), now: () => 1800000000000 }
  const response = await getResponse(
    url,
    async () =>
      new Response("", { status: ++calls === 1 ? 429 : 200, headers: { "retry-after": "2" } }),
    options,
  )
  assert.equal(response.status, 200)
  assert.deepEqual(waits, [2000])
  assert.equal(calls, 2)
  calls = 0
  const later = await getResponse(
    url,
    async () => {
      calls++
      return new Response("", { status: 429, headers: { "retry-after": "120" } })
    },
    options,
  )
  assert.equal(later.status, 429)
  assert.equal(calls, 1)
  calls = 0
  await getResponse(
    url,
    async () => {
      calls++
      return new Response("", { status: 403 })
    },
    options,
  )
  assert.equal(calls, 1)
})

test("syntax highlighting wrappers do not signal content changes, but code indentation does", async () => {
  const plain = html("<h1>Guide</h1><pre><code>if ready:\n  run()</code></pre>")
  const highlighted = html(
    "<h1><span>Guide</span></h1><pre><code><span>if</span> <span>ready:</span>\n  <span>run()</span></code></pre>",
  )
  assert.equal(await pageFingerprint(plain, url), await pageFingerprint(highlighted, url))
  assert.notEqual(
    await pageFingerprint(plain, url),
    await pageFingerprint(plain.replace("  run()", "run()"), url),
  )
})
