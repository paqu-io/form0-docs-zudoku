import { INDEXNOW_BUILD_DIRECTORY } from "./indexnow-config.mjs"
import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { buildManifest, liveManifest } from "./indexnow/content.mjs"
import { changes, planPublication, validateManifest, validateState } from "./indexnow/state.mjs"
import { loadRemoteState, saveRemoteState } from "./indexnow/remote-state.mjs"
import { notifyPending, verifyPublication } from "./indexnow/notify.mjs"

const directory = resolve("indexnow")
const manifestPath = resolve(directory, "manifest.json")
const statePath = resolve(directory, "state.json")
const command = process.argv[2]

async function writeJson(path, data) {
  await mkdir(directory, { recursive: true })
  await writeFile(`${path}.tmp`, `${JSON.stringify(data, null, 2)}\n`)
  await rename(`${path}.tmp`, path)
}

async function summary(message) {
  console.log(message)
  if (process.env.GITHUB_STEP_SUMMARY)
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `\n${message}\n`)
}

function productionOnly() {
  if (
    process.env.GITHUB_ACTIONS !== "true" ||
    process.env.GITHUB_REF !== "refs/heads/main" ||
    process.env.INDEXNOW_PRODUCTION !== "true"
  ) {
    throw new Error(
      "Production notification commands run only in the main production workflow; use indexnow:plan locally",
    )
  }
}

async function save(state) {
  validateState(state)
  await writeJson(statePath, state)
  await saveRemoteState(state)
}

try {
  if (command === "manifest") {
    const manifest = await buildManifest(INDEXNOW_BUILD_DIRECTORY)
    await writeJson(manifestPath, manifest)
    await summary(
      `IndexNow: built a stable manifest for ${Object.keys(manifest.pages).length} canonical pages. No URLs submitted.`,
    )
  } else if (command === "plan") {
    const current = validateManifest(JSON.parse(await readFile(manifestPath, "utf8")))
    const previous = await liveManifest()
    console.log(JSON.stringify(changes(previous, current), null, 2))
    await summary(
      "IndexNow: read-only comparison against production. No state changed and no URLs submitted.",
    )
  } else if (["prepare", "notify", "retry"].includes(command)) {
    productionOnly()
    if (command === "prepare") {
      let state = await loadRemoteState()
      if (state === null) {
        state = { version: 1, published: await liveManifest(), pending: [] }
        await summary(
          "IndexNow: initialized publication state from the verified live baseline; unchanged pages will not be submitted.",
        )
      } else {
        validateState(state)
        await summary(
          `IndexNow: restored publication state with ${state.pending.length} pending URLs.`,
        )
      }
      // Retain the checked candidate before deployment too. A retry can recover
      // a job interrupted after rsync but before the notification step.
      state.candidate = validateManifest(JSON.parse(await readFile(manifestPath, "utf8")))
      await save(state)
    } else {
      let state =
        command === "retry"
          ? await loadRemoteState()
          : JSON.parse(await readFile(statePath, "utf8"))
      if (state === null)
        throw new Error("No publication state yet; run a production deployment first")
      validateState(state)
      if (command === "retry" && state.candidate) {
        const recovered = planPublication(state, state.candidate)
        // A failed or partial rsync must not promote an unpublished candidate.
        await verifyPublication(recovered)
        state = recovered
      }
      if (command === "notify") {
        const current = validateManifest(JSON.parse(await readFile(manifestPath, "utf8")))
        state = planPublication(state, current)
      }
      // Durable outbox comes first: failed verification or submissions cannot lose work.
      await save(state)
      const result = await notifyPending(state, { save })
      if (result.verificationPending)
        throw new Error(
          `HTTP 202: key validation pending; ${state.pending.length} URLs retained for a later retry`,
        )
      if (result.received === 0) {
        await summary("IndexNow: no changed or pending URLs; no request sent.")
      } else {
        await summary(
          `IndexNow: ${result.received} URLs received (HTTP 200), ${state.pending.length} pending. Receipt does not guarantee indexing.`,
        )
      }
    }
  } else {
    throw new Error("Usage: node scripts/indexnow.mjs manifest|plan|prepare|notify|retry")
  }
} catch (error) {
  const message = `IndexNow: ${error.message.replace(/[\r\n]/g, " ")}`
  if (process.env.GITHUB_ACTIONS === "true") console.warn(`::warning::${message}`)
  else console.error(message)
  await summary(`${message}. A notification failure does not roll back the deployed site.`)
  process.exitCode = 1
}
