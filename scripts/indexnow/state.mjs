import { canonicalPageUrl } from "./content.mjs"
import { SITE_ORIGIN } from "../indexnow-config.mjs"

export function validateManifest(manifest) {
  if (
    manifest?.version !== 1 ||
    manifest.origin !== SITE_ORIGIN ||
    !manifest.pages ||
    Array.isArray(manifest.pages) ||
    typeof manifest.pages !== "object"
  ) {
    throw new Error("Unsupported IndexNow manifest; do not discard publication state")
  }
  for (const [url, fingerprint] of Object.entries(manifest.pages)) {
    canonicalPageUrl(url)
    if (!/^[a-f0-9]{64}$/.test(fingerprint)) throw new Error("Invalid page fingerprint")
  }
  return manifest
}

export function validateState(state) {
  if (state?.version !== 1 || !Array.isArray(state.pending))
    throw new Error("Unsupported IndexNow publication state")
  validateManifest(state.published)
  if (state.candidate) validateManifest(state.candidate)
  state.pending.forEach(canonicalPageUrl)
  if (new Set(state.pending).size !== state.pending.length)
    throw new Error("Duplicate pending URLs")
  return state
}

export function changes(previous, current) {
  validateManifest(previous)
  validateManifest(current)
  return {
    added: Object.keys(current.pages)
      .filter((url) => !(url in previous.pages))
      .sort(),
    changed: Object.keys(current.pages)
      .filter((url) => url in previous.pages && previous.pages[url] !== current.pages[url])
      .sort(),
    removed: Object.keys(previous.pages)
      .filter((url) => !(url in current.pages))
      .sort(),
  }
}

/** Advance publication, never acknowledgement: pending work survives every deploy. */
export function planPublication(state, current) {
  validateState(state)
  const delta = changes(state.published, current)
  return {
    version: 1,
    published: current,
    pending: [...new Set([...state.pending, ...Object.values(delta).flat()])].sort(),
  }
}
