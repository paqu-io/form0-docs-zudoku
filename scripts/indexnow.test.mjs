import assert from "node:assert/strict"
import { mkdtemp, mkdir, readFile, writeFile, chmod, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { promisify } from "node:util"
import { execFile } from "node:child_process"
import { test } from "node:test"
import { createServer } from "node:net"
import { canonicalPageUrl, pageFingerprint, sitemapUrls } from "./indexnow/content.mjs"
import { changes, planPublication, validateState } from "./indexnow/state.mjs"
import { notifyPending, verifyKey } from "./indexnow/notify.mjs"
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH } from "./indexnow-config.mjs"

test("state reads tolerate the observed 70-second SSH setup delay within a bounded timeout", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "paqu-indexnow-slow-ssh-"))
  // Scale production seconds to milliseconds so this exercises real delayed
  // transport and the actual helper without a minute-long regression test.
  const scale = 10
  const server = createServer((socket) => {
    const timer = setTimeout(() => socket.end("null"), 70 * scale)
    socket.on("error", () => {})
    socket.on("close", () => clearTimeout(timer))
  })
  await new Promise((resolveReady) => server.listen(0, "127.0.0.1", resolveReady))
  try {
    const executable = join(temporary, "ssh")
    await writeFile(
      executable,
      `#!/usr/bin/env node
const {connect} = require('node:net');
const option = process.argv.find(arg => arg.startsWith('ConnectTimeout='));
const timeout = Number(option?.split('=')[1]);
if (!Number.isFinite(timeout) || timeout > 120) process.exit(9);
const socket = connect(Number(process.env.TEST_STATE_PORT), '127.0.0.1');
const timer = setTimeout(() => {
 process.stderr.write('Connection timed out during banner exchange');
 socket.destroy(); process.exitCode = 255;
}, timeout * ${scale});
socket.on('data',data=>process.stdout.write(data));
socket.on('end',()=>clearTimeout(timer));
socket.on('error',()=>{clearTimeout(timer);process.exitCode=255;});
`,
    )
    await chmod(executable, 0o755)
    const module = new URL("./indexnow/remote-state.mjs", import.meta.url).href
    const source = `import {loadRemoteState} from ${JSON.stringify(module)};try{console.log(JSON.stringify(await loadRemoteState()));}catch(error){console.error(error.message);process.exitCode=1;}`
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ["--input-type=module", "-e", source],
      {
        env: {
          ...process.env,
          PATH: `${temporary}:${process.env.PATH}`,
          DEPLOY_HOST: "fixture-host.invalid",
          DEPLOY_USER: "fixture-user",
          DEPLOY_PORT: "22",
          TEST_STATE_PORT: String(server.address().port),
        },
      },
    )
    assert.equal(stdout.trim(), "null")
  } finally {
    await new Promise((resolveClosed) => server.close(resolveClosed))
    await rm(temporary, { recursive: true, force: true })
  }
})

test("SSH diagnostics identify read/write failures without exposing remote output or configuration", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "paqu-indexnow-ssh-"))
  const module = new URL("./indexnow/remote-state.mjs", import.meta.url).href
  try {
    const executable = join(temporary, "ssh")
    await writeFile(
      executable,
      `#!/usr/bin/env node
const scenario = JSON.parse(process.env.TEST_SSH_SCENARIO);
process.stderr.write(scenario.stderr || '');
process.stdout.write(scenario.stdout || '');
process.exitCode = scenario.code;
`,
    )
    await chmod(executable, 0o755)
    const scenarios = [
      [
        "loadRemoteState",
        {
          code: 1,
          stderr:
            "rrsync: This key only allows rsync commands; private fixture-user@fixture-host.invalid",
        },
        /read.*restricted-command.*exit 1/i,
      ],
      [
        "loadRemoteState",
        { code: 255, stderr: "fixture-user@fixture-host.invalid: Permission denied (publickey)." },
        /read.*authentication.*exit 255/i,
      ],
      [
        "loadRemoteState",
        { code: 255, stderr: "Host key verification failed for fixture-host.invalid" },
        /read.*host-key.*exit 255/i,
      ],
      [
        "loadRemoteState",
        { code: 255, stderr: "ssh: connect to host fixture-host.invalid: Connection refused" },
        /read.*connection.*exit 255/i,
      ],
      [
        "saveRemoteState",
        { code: 1, stderr: "mkdir: cannot create private/state: Permission denied" },
        /write.*state-permissions.*exit 1/i,
      ],
      [
        "loadRemoteState",
        { code: 0, stdout: "PRIVATE unexpected remote output fixture-user fixture-host.invalid" },
        /read.*invalid JSON/i,
      ],
      [
        "loadRemoteState",
        { code: 42, stderr: "PRIVATE fixture-user fixture-host.invalid unknown diagnostic" },
        /read.*unclassified.*exit 42/i,
      ],
    ]
    for (const [operation, scenario, expected] of scenarios) {
      const source = `import {${operation}} from ${JSON.stringify(module)};try{await ${operation}({version:1});}catch(error){console.log(error.message);process.exitCode=1;}`
      let result
      try {
        result = await exec(process.execPath, ["--input-type=module", "-e", source], {
          env: {
            ...process.env,
            PATH: `${temporary}:${process.env.PATH}`,
            DEPLOY_HOST: "fixture-host.invalid",
            DEPLOY_USER: "fixture-user",
            DEPLOY_PORT: "22",
            TEST_SSH_SCENARIO: JSON.stringify(scenario),
          },
        })
        assert.fail("An SSH or state-format failure must not succeed")
      } catch (error) {
        result = error
      }
      assert.match(result.stdout, expected)
      assert.doesNotMatch(
        result.stdout + result.stderr,
        /fixture-host|fixture-user|PRIVATE|private\/state/,
      )
    }
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
})

const exec = promisify(execFile)
const origin = "https://docs.form0.dev"
const url = `${origin}/about`
const html = (
  page = url,
  body = "<h1>About</h1><p>Useful content</p>",
  extraHead = "",
  chrome = "old",
) =>
  `<!doctype html><html><head><title>About</title><meta name="description" content="Description"><meta name="robots" content="index, follow"><link rel="canonical" href="${page}">${extraHead}</head><body><nav>${chrome}</nav><main class="layout">${body}</main><footer>${chrome}</footer><script src="/bundle-${chrome}.js"></script></body></html>`
const manifest = (pages) => ({ version: 1, origin, pages })
const state = (pages, pending = Object.keys(pages)) => ({
  version: 1,
  published: manifest(pages),
  pending,
})
const digestA = "a".repeat(64)
const digestB = "b".repeat(64)

test("rejects alternate origins, noncanonical routes and assets before notification", () => {
  for (const value of [
    "https://evil.example/about",
    "http://docs.form0.dev/about",
    "https://docs.form0.dev:8443/about",
    "https://user@docs.form0.dev/about",
    `${url}?x=1`,
    `${url}#section`,
    `${url}/`,
    `${origin}/404`,
    `${origin}/robots.txt`,
    `${origin}/%2e%2e/admin`,
  ]) {
    assert.throws(() => canonicalPageUrl(value))
  }
  assert.equal(canonicalPageUrl(`${origin}/es/blog/new-post`), `${origin}/es/blog/new-post`)
})

test("fingerprints ignore script hashes, footer, classes and whitespace but detect content and SEO changes", async () => {
  const base = await pageFingerprint(html(), url)
  assert.equal(
    await pageFingerprint(
      html(
        url,
        "<h1> About </h1> <p>Useful  content</p>",
        "<link rel=stylesheet href=/new.css>",
        "new",
      ),
      url,
    ),
    base,
  )
  assert.notEqual(
    await pageFingerprint(html().replace("Useful content", "Changed content"), url),
    base,
  )
  assert.notEqual(
    await pageFingerprint(html().replace("Description", "New description"), url),
    base,
  )
  assert.notEqual(await pageFingerprint(html().replace("<title>About", "<title>Studio"), url), base)
  assert.notEqual(
    await pageFingerprint(html(url, '<a href="/contact">Contact</a>'), url),
    await pageFingerprint(html(url, '<a href="/blog">Contact</a>'), url),
  )
})

test("fingerprints detect structured data and image bytes without executing scripts", async () => {
  const first = html(
    url,
    '<h1>About</h1><img src="/picture.png" alt="Studio">',
    '<script type="application/ld+json">{"a":1,"b":2}</script>',
  )
  const reordered = first.replace('{"a":1,"b":2}', '{"b":2,"a":1}')
  const base = await pageFingerprint(first, url, async () => Buffer.from("image one"))
  assert.equal(await pageFingerprint(reordered, url, async () => Buffer.from("image one")), base)
  assert.notEqual(await pageFingerprint(first, url, async () => Buffer.from("image two")), base)
  assert.notEqual(
    await pageFingerprint(first.replace('"a":1', '"a":3'), url, async () =>
      Buffer.from("image one"),
    ),
    base,
  )
})

test("noindex, absent content and canonical mismatches fail closed", async () => {
  await assert.rejects(
    pageFingerprint(html().replace('content="index, follow"', 'content="noindex, follow"'), url),
  )
  await assert.rejects(
    pageFingerprint(html().replace("<main", "<section").replace("</main>", "</section>"), url),
  )
  await assert.rejects(pageFingerprint(html(`${origin}/contact`), url))
  assert.deepEqual(
    sitemapUrls(
      `<urlset><url><loc>${origin}/es</loc></url><url><loc>${origin}/</loc></url></urlset>`,
    ),
    [`${origin}/`, `${origin}/es`],
  )
  assert.throws(() =>
    sitemapUrls(
      `<urlset><url><loc>${origin}/</loc></url><url><loc>${origin}/</loc></url></urlset>`,
    ),
  )
})

test("changes distinguish added, edited and removed locale URLs and preserve failed work", () => {
  const previous = manifest({
    [url]: digestA,
    [`${origin}/es/about`]: digestA,
    [`${origin}/old`]: digestA,
  })
  const current = manifest({
    [url]: digestB,
    [`${origin}/es/about`]: digestA,
    [`${origin}/new`]: digestA,
  })
  assert.deepEqual(changes(previous, current), {
    added: [`${origin}/new`],
    changed: [url],
    removed: [`${origin}/old`],
  })
  const next = planPublication(
    { version: 1, published: previous, pending: [`${origin}/es/about`] },
    current,
  )
  assert.deepEqual(next.pending, [url, `${origin}/es/about`, `${origin}/new`, `${origin}/old`])
  assert.deepEqual(planPublication(next, current).pending, next.pending)
  assert.throws(() => validateState({ ...next, pending: ["https://evil.example/"] }))
})

async function notificationFixture({
  statuses = [200],
  live = html(),
  page = url,
  key = `${INDEXNOW_KEY}\n`,
  mediaType = "application/octet-stream",
  pageStatus = 200,
  headers = {},
} = {}) {
  const fingerprint = await pageFingerprint(html(page), page)
  const ledger = state({ [page]: fingerprint })
  const posts = []
  const sleeps = []
  const saves = []
  let index = 0
  const fetchImpl = async (request, options) => {
    const value = String(request)
    if (value === `${origin}${INDEXNOW_KEY_PATH}`)
      return new Response(key, { headers: { "content-type": mediaType } })
    if (value === "https://api.indexnow.org/indexnow") {
      posts.push(JSON.parse(options.body))
      const status = statuses[Math.min(index++, statuses.length - 1)]
      if (status === "network") throw new Error("Network unavailable")
      return new Response("", { status, headers })
    }
    assert.equal(value, page)
    return new Response(live, { status: pageStatus })
  }
  const options = {
    fetchImpl,
    sleep: async (ms) => sleeps.push(ms),
    now: () => 1_800_000_000_000,
    save: async (next) => saves.push(structuredClone(next)),
  }
  return { ledger, posts, sleeps, saves, options }
}

test("HTTP 200 acknowledges only verified canonical pages, with declared host and key", async () => {
  const f = await notificationFixture()
  assert.deepEqual(await notifyPending(f.ledger, f.options), {
    received: 1,
    verificationPending: false,
  })
  assert.deepEqual(f.posts[0].urlList, [url])
  assert.equal(f.posts[0].host, "docs.form0.dev")
  assert.equal(f.posts[0].key, INDEXNOW_KEY)
  assert.deepEqual(f.saves[0].pending, [])
})

test("HTTP 202 is not acknowledgement and retains the queue for a later retry", async () => {
  const f = await notificationFixture({ statuses: [202] })
  assert.deepEqual(await notifyPending(f.ledger, f.options), {
    received: 0,
    verificationPending: true,
  })
  assert.deepEqual(f.saves[0].pending, [url])
  assert.equal(f.posts.length, 1)
})

test("stale deployment, wrong key, HTML fallback and redirect prevent POSTs", async () => {
  for (const values of [
    { live: html().replace("Useful content", "stale") },
    { key: "wrong" },
    { mediaType: "text/html" },
    { pageStatus: 301 },
  ]) {
    const f = await notificationFixture(values)
    await assert.rejects(notifyPending(f.ledger, f.options))
    assert.equal(f.posts.length, 0)
    assert.deepEqual(f.ledger.pending, [url])
  }
  await verifyKey(
    async () => new Response(`${INDEXNOW_KEY}\n`, { headers: { "content-type": "text/plain" } }),
  )
})

test("removed pages require 404/410, redirect or explicit noindex before submission", async () => {
  for (const status of [404, 410, 200]) {
    const f = await notificationFixture({
      pageStatus: status,
      live:
        status === 200 ? html().replace('content="index, follow"', 'content="noindex"') : "gone",
    })
    f.ledger.published = manifest({})
    await notifyPending(f.ledger, f.options)
    assert.equal(f.posts.length, 1)
  }
  const f = await notificationFixture()
  f.ledger.published = manifest({})
  await assert.rejects(notifyPending(f.ledger, f.options), /still appears indexable/)
  assert.equal(f.posts.length, 0)
})

test("transient failures retry within bounds; permanent failures and long Retry-After retain work", async () => {
  for (const statuses of [
    [503, 200],
    ["network", 200],
    [429, 200],
  ]) {
    const f = await notificationFixture({ statuses, headers: { "retry-after": "2" } })
    await notifyPending(f.ledger, f.options)
    assert.equal(f.posts.length, 2)
    assert.equal(f.sleeps.length, 1)
    if (statuses[0] === 429) assert.equal(f.sleeps[0], 2000)
  }
  for (const [statuses, headers, attempts] of [
    [[403], {}, 1],
    [[422], {}, 1],
    [[503], {}, 3],
    [[429], { "retry-after": "120" }, 1],
  ]) {
    const f = await notificationFixture({ statuses, headers })
    await assert.rejects(notifyPending(f.ledger, f.options))
    assert.equal(f.posts.length, attempts)
    assert.deepEqual(f.ledger.pending, [url])
  }
})

test("no change and no pending work send nothing", async () => {
  const f = await notificationFixture()
  f.ledger.pending = []
  f.options.fetchImpl = () => assert.fail("No network request expected")
  assert.deepEqual(await notifyPending(f.ledger, f.options), {
    received: 0,
    verificationPending: false,
  })
})

test("production controller baselines before deployment, persists before POST, and can retry without redeployment", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "paqu-indexnow-test-"))
  const controller = resolve("scripts/indexnow.mjs")
  try {
    const bin = join(temporary, "bin")
    const remoteHome = join(temporary, "remote")
    await mkdir(bin)
    await mkdir(remoteHome)
    await mkdir(join(temporary, "indexnow"))
    await writeFile(
      join(bin, "ssh"),
      `#!/usr/bin/env node
const fs = require('node:fs');
const {spawn} = require('node:child_process');
const command = process.argv.at(-1);
if(process.env.TEST_FAIL_WRITE==='1' && !command.startsWith('if test')) process.exit(1);
const child = spawn('sh',['-c',command],{cwd:process.env.TEST_REMOTE_HOME,stdio:'inherit'});
child.on('exit',code=>{
 if(code===0&&!command.startsWith('if test')) fs.appendFileSync(process.env.TEST_EVENTS,'save\\n');
 process.exitCode=code;
});
`,
    )
    await chmod(join(bin, "ssh"), 0o755)
    const liveFile = join(temporary, "live.json")
    const events = join(temporary, "events.log")
    const remote = join(remoteHome, ".local/state/form0-docs-zudoku/indexnow/state.json")
    const fetchModule = join(temporary, "fetch.mjs")
    await writeFile(
      fetchModule,
      `import fs from 'node:fs';
globalThis.fetch = async (request, options) => {
 const url=String(request);const live=JSON.parse(fs.readFileSync(process.env.TEST_LIVE));
 if(url==='https://api.indexnow.org/indexnow') {
  const state=JSON.parse(fs.readFileSync(process.env.TEST_LEDGER));
  const payload=JSON.parse(options.body);
  if(!payload.urlList.every(url=>state.pending.includes(url))) throw new Error('Outbox was not durable before POST');
  fs.appendFileSync(process.env.TEST_EVENTS,'post\\n');
  return new Response('',{status:Number(process.env.TEST_STATUS||200)});
 }
 if(url===${JSON.stringify(`${origin}${INDEXNOW_KEY_PATH}`)}) return new Response(${JSON.stringify(`${INDEXNOW_KEY}\n`)},{headers:{'content-type':'application/octet-stream'}});
 if(url==='https://docs.form0.dev/sitemap.xml') return new Response('<urlset>'+Object.keys(live).map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>');
 return new Response(live[url]||'gone',{status:live[url]?200:404});
};`,
    )
    const environment = {
      ...process.env,
      GITHUB_ACTIONS: "true",
      GITHUB_REF: "refs/heads/main",
      INDEXNOW_PRODUCTION: "true",
      PATH: `${bin}:${process.env.PATH}`,
      DEPLOY_HOST: "test.example",
      DEPLOY_USER: "test",
      DEPLOY_PORT: "22",
      TEST_LEDGER: remote,
      TEST_REMOTE_HOME: remoteHome,
      TEST_LIVE: liveFile,
      TEST_EVENTS: events,
      GITHUB_STEP_SUMMARY: join(temporary, "summary.md"),
    }
    const run = (command, overrides = {}) =>
      exec(process.execPath, ["--import", fetchModule, controller, command], {
        cwd: temporary,
        env: { ...environment, ...overrides },
      })
    const changed = html().replace("Useful content", "Newly published content")
    const fingerprint = await pageFingerprint(changed, url)
    await writeFile(
      join(temporary, "indexnow/manifest.json"),
      JSON.stringify(manifest({ [url]: fingerprint })),
    )
    await writeFile(liveFile, JSON.stringify({ [url]: html() }))
    await run("prepare")
    const prepared = JSON.parse(await readFile(remote, "utf8"))
    assert.deepEqual(prepared.pending, [])
    assert.equal(prepared.candidate.pages[url], fingerprint)
    // Retry cannot promote the candidate if deployment never happened.
    await assert.rejects(run("retry"))
    await writeFile(liveFile, JSON.stringify({ [url]: changed }))
    // A failed ledger write must prevent submission, even though content is live.
    await assert.rejects(run("notify", { TEST_FAIL_WRITE: "1" }))
    assert.equal((await readFile(events, "utf8")).includes("post"), false)
    await assert.rejects(run("notify", { TEST_STATUS: "202" }))
    assert.deepEqual(JSON.parse(await readFile(remote, "utf8")).pending, [url])
    await run("retry")
    assert.deepEqual(JSON.parse(await readFile(remote, "utf8")).pending, [])
    assert.match(await readFile(events, "utf8"), /^save\nsave\npost\nsave\nsave\npost\nsave\n$/)
    // Recover a second release interrupted after rsync but before notify.
    const interrupted = changed.replace("Newly published content", "Next publication")
    const nextFingerprint = await pageFingerprint(interrupted, url)
    await writeFile(
      join(temporary, "indexnow/manifest.json"),
      JSON.stringify(manifest({ [url]: nextFingerprint })),
    )
    await run("prepare")
    await writeFile(liveFile, JSON.stringify({ [url]: interrupted }))
    await run("retry")
    const recovered = JSON.parse(await readFile(remote, "utf8"))
    assert.equal(recovered.published.pages[url], nextFingerprint)
    assert.deepEqual(recovered.pending, [])
    assert.equal(recovered.candidate, undefined)
    await assert.rejects(run("retry", { GITHUB_REF: "refs/heads/feature" }))
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
})
