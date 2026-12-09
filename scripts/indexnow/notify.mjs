import { setTimeout as delay } from "node:timers/promises"
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH } from "../indexnow-config.mjs"
import { SITE_ORIGIN } from "../indexnow-config.mjs"
import {
  mapConcurrent,
  canonicalPageUrl,
  getResponse,
  isNoindex,
  liveAssetReader,
  pageFingerprint,
} from "./content.mjs"
import { validateState } from "./state.mjs"

const ENDPOINT = "https://api.indexnow.org/indexnow"

export async function verifyKey(fetchImpl = fetch) {
  const url = new URL(INDEXNOW_KEY_PATH, SITE_ORIGIN)
  const response = await getResponse(url, fetchImpl)
  if (response.status !== 200) throw new Error(`Expected HTTP 200, received ${response.status}`)
  const contentType = response.headers.get("content-type") || ""
  const mediaType = contentType.split(";", 1)[0].trim().toLowerCase()
  // Static hosts may send a generic MIME type; exact UTF-8 bytes are decisive.
  if (!["text/plain", "application/octet-stream"].includes(mediaType)) {
    throw new Error(
      `Expected text/plain or application/octet-stream, received ${contentType || "no Content-Type"}`,
    )
  }
  if (!Buffer.from(await response.arrayBuffer()).equals(Buffer.from(`${INDEXNOW_KEY}\n`, "utf8"))) {
    throw new Error("Response does not match the published key file; check routing and caching")
  }
}

export async function verifyPublication(state, fetchImpl = fetch) {
  validateState(state)
  await verifyKey(fetchImpl)
  const readAsset = liveAssetReader(fetchImpl)
  await mapConcurrent(state.pending, async (url) => {
    const response = await getResponse(url, fetchImpl)
    const fingerprint = state.published.pages[url]
    if (fingerprint) {
      if (
        response.status !== 200 ||
        (await pageFingerprint(await response.text(), url, readAsset)) !== fingerprint
      ) {
        throw new Error(`Production does not match the checked publication at ${url}`)
      }
    } else {
      const redirect =
        [301, 302, 307, 308].includes(response.status) && response.headers.get("location")
      if ([404, 410].includes(response.status) || redirect) return
      if (response.status === 200 && isNoindex(await response.text())) return
      throw new Error(`Removed page still appears indexable at ${url}`)
    }
  })
}

async function postBatch(urls, { fetchImpl, sleep, now }) {
  urls.forEach(canonicalPageUrl)
  for (let attempt = 0; attempt < 3; attempt++) {
    let response
    try {
      response = await fetchImpl(ENDPOINT, {
        method: "POST",
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host: new URL(SITE_ORIGIN).host,
          key: INDEXNOW_KEY,
          keyLocation: `${SITE_ORIGIN}${INDEXNOW_KEY_PATH}`,
          urlList: urls,
        }),
      })
    } catch {
      if (attempt === 2) throw new Error("IndexNow transport failed after three attempts")
      await sleep(1000 * 2 ** attempt)
      continue
    }
    if ([200, 202].includes(response.status)) return response.status
    if (response.status !== 429 && response.status < 500)
      throw new Error(`IndexNow rejected the batch (HTTP ${response.status})`)
    if (attempt === 2)
      throw new Error(`IndexNow unavailable after three attempts (HTTP ${response.status})`)
    const retryAfter = response.headers.get("retry-after")
    let wait = 1000 * 2 ** attempt
    if (retryAfter) {
      const seconds = Number(retryAfter)
      const requested = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retryAfter) - now()
      if (Number.isFinite(requested)) wait = Math.max(wait, requested)
    }
    // Respect a long Retry-After by retaining work for a later workflow run.
    if (wait > 5000) throw new Error("IndexNow requested a later retry; pending URLs were retained")
    await sleep(wait)
  }
}

/** Caller persists the outbox before entering this function. No receipt means no acknowledgement. */
export async function notifyPending(
  state,
  { fetchImpl = fetch, save, sleep = delay, now = Date.now } = {},
) {
  validateState(state)
  if (typeof save !== "function") throw new Error("A durable state writer is required")
  if (!state.pending.length) return { received: 0, verificationPending: false }
  await verifyPublication(state, fetchImpl)
  let received = 0
  while (state.pending.length) {
    const batch = state.pending.slice(0, 10_000)
    const status = await postBatch(batch, { fetchImpl, sleep, now })
    state.lastResult = { status, at: new Date(now()).toISOString() }
    if (status === 202) {
      await save(state)
      return { received, verificationPending: true }
    }
    state.pending = state.pending.slice(batch.length)
    await save(state)
    received += batch.length
  }
  return { received, verificationPending: false }
}
