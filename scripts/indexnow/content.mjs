import { setTimeout as delay } from "node:timers/promises"
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { parse } from "parse5"
import {
  SITE_ORIGIN,
  INDEXNOW_KEY,
  INDEXNOW_KEY_PATH,
  INDEXNOW_DOCUMENTATION,
  INDEXNOW_ALLOW_FIRST_PUBLICATION,
} from "../indexnow-config.mjs"

const ORIGIN = new URL(SITE_ORIGIN).origin
const hash = (value) => createHash("sha256").update(value).digest("hex")
const normalized = (value) => value.replace(/\s+/g, " ").trim()
const attrs = (node) =>
  Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]))
const all = (node) => [node, ...(node.childNodes || []).flatMap(all)]
const ignored = new Set(["script", "style", "template", "svg", "noscript"])
const semanticTags = new Set([
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "a",
  "img",
  "picture",
  "source",
  "ul",
  "ol",
  "li",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "blockquote",
  "pre",
  "code",
  "strong",
  "em",
  "time",
  "details",
  "summary",
  "br",
  "video",
  "iframe",
])
const contentAttrs = new Set(["href", "src", "alt", "title", "datetime", "poster", "srcset"])

/** Only canonical public HTML routes can enter manifests or submission state. */
export function canonicalPageUrl(value) {
  const url = new URL(value)
  if (
    url.origin !== ORIGIN ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(url.pathname) ||
    url.href !== value ||
    url.pathname === "/404" ||
    /^\/(?:assets|_astro)(?:\/|$)/.test(url.pathname) ||
    (!INDEXNOW_DOCUMENTATION && /^\/api(?:\/|$)/.test(url.pathname))
  )
    throw new Error(`Not a canonical site page URL: ${value}`)
  return url.href
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable)
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, stable(value[key])]),
    )
  }
  return value
}

function compactText(children, preserveWhitespace = false) {
  const result = []
  let text = ""
  const flush = () => {
    const value = preserveWhitespace ? text : normalized(text)
    if (value) result.push(value)
    text = ""
  }
  for (const child of children) {
    if (typeof child === "string") text += child
    else {
      flush()
      result.push(child)
    }
  }
  flush()
  return result
}

function meaningful(node) {
  if (ignored.has(node.tagName)) return []
  if (node.nodeName === "#text") return [node.value]
  const children = (node.childNodes || []).flatMap(meaningful)
  if (!semanticTags.has(node.tagName)) return children
  const properties = Object.fromEntries(
    Object.entries(attrs(node))
      .filter(([key]) => contentAttrs.has(key))
      .sort(),
  )
  return [[node.tagName, properties, compactText(children, ["pre", "code"].includes(node.tagName))]]
}

export function isNoindex(html) {
  return all(parse(html)).some(
    (node) =>
      node.tagName === "meta" &&
      ["robots", "bingbot"].includes((attrs(node).name || "").toLowerCase()) &&
      /(?:^|[,\s])(?:noindex|none)(?:$|[,\s])/i.test(attrs(node).content || ""),
  )
}

/** Excludes chrome, styling, scripts, generated IDs and build timestamps. */
export async function pageFingerprint(html, url, readAsset = async () => null) {
  canonicalPageUrl(url)
  const nodes = all(parse(html))
  const main = nodes.filter((node) => node.tagName === "main")
  const head = nodes.find((node) => node.tagName === "head")
  const headNodes = head ? all(head) : []
  const canonicals = headNodes.filter(
    (node) => node.tagName === "link" && attrs(node).rel === "canonical",
  )
  if (
    isNoindex(html) ||
    main.length !== 1 ||
    canonicals.length !== 1 ||
    attrs(canonicals[0]).href !== url
  ) {
    throw new Error(`Missing main content, indexability or matching canonical at ${url}`)
  }
  const metadata = nodes
    .flatMap((node) => {
      const properties = attrs(node)
      if (
        !headNodes.includes(node) &&
        !(node.tagName === "script" && properties.type === "application/ld+json")
      )
        return []
      if (node.tagName === "title")
        return [["title", normalized((node.childNodes || []).map((n) => n.value || "").join(""))]]
      if (
        node.tagName === "meta" &&
        /^(description|robots|og:|twitter:)/.test(properties.name || properties.property || "")
      ) {
        return [[properties.name || properties.property, properties.content || ""]]
      }
      if (node.tagName === "link" && (properties.rel === "canonical" || properties.hreflang)) {
        return [[properties.rel, properties.hreflang || "", properties.href]]
      }
      if (node.tagName === "script" && properties.type === "application/ld+json") {
        return [
          [
            "jsonld",
            stable(JSON.parse((node.childNodes || []).map((n) => n.value || "").join(""))),
          ],
        ]
      }
      return []
    })
    .sort((a, b) => {
      const left = JSON.stringify(a)
      const right = JSON.stringify(b)
      return left < right ? -1 : left > right ? 1 : 0
    })
  const prose = INDEXNOW_DOCUMENTATION
    ? all(main[0]).filter((node) => (attrs(node).class || "").split(/\s+/).includes("prose"))
    : []
  const content = prose.length === 1 ? prose[0] : main[0]
  const imageUrls = new Set(
    [
      ...all(content).flatMap((node) => (node.tagName === "img" ? [attrs(node).src] : [])),
      ...headNodes.flatMap((node) =>
        attrs(node).property === "og:image" ? [attrs(node).content] : [],
      ),
    ]
      .filter(Boolean)
      .map((src) => new URL(src, url).href),
  )
  const images = []
  for (const src of [...imageUrls].sort()) {
    const image = new URL(src)
    if (image.origin !== ORIGIN || !/\.(png|jpe?g|webp|avif|svg)$/i.test(image.pathname)) continue
    const bytes = await readAsset(src)
    if (bytes !== null) images.push([src, hash(bytes)])
  }
  return hash(JSON.stringify([metadata, compactText(meaningful(content)), images]))
}

export function sitemapUrls(xml) {
  if (!/<urlset[\s>]/.test(xml)) throw new Error("Expected a sitemap urlset")
  const urls = all(parse(xml))
    .filter((node) => node.tagName === "loc")
    .map((node) =>
      canonicalPageUrl(
        (node.childNodes || [])
          .map((n) => n.value || "")
          .join("")
          .trim(),
      ),
    )
  if (!urls.length || new Set(urls).size !== urls.length)
    throw new Error("Empty or duplicate sitemap URLs")
  return urls.sort()
}

let nextRequestAt = 0

export async function getResponse(url, fetchImpl = fetch, { sleep = delay, now = Date.now } = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    // Hundreds of docs pages must not burst against the production rate limiter.
    // Injected unit-test transports need no real-network pacing.
    if (INDEXNOW_DOCUMENTATION && fetchImpl === fetch) {
      const wait = Math.max(0, nextRequestAt - now())
      nextRequestAt = Math.max(now(), nextRequestAt) + 500
      if (wait) await sleep(wait)
    }
    const response = await fetchImpl(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
      headers: { "Cache-Control": "no-cache" },
    })
    if (![429, 502, 503, 504].includes(response.status) || attempt === 2) return response
    const retryAfter = response.headers.get("retry-after")
    const requested =
      retryAfter === null
        ? 0
        : /^\d+$/.test(retryAfter)
          ? Number(retryAfter) * 1000
          : Date.parse(retryAfter) - now()
    const wait = Math.max(1000 * 2 ** attempt, Number.isFinite(requested) ? requested : 0)
    // Do not hammer a host requesting a later retry, nor hang the deploy forever.
    if (wait > 30_000) return response
    await response.body?.cancel()
    await sleep(wait)
  }
}

async function liveText(url, fetchImpl) {
  const response = await getResponse(url, fetchImpl)
  if (response.status !== 200)
    throw new Error(`Expected HTTP 200 at ${url}; received ${response.status}`)
  return response.text()
}

export function liveAssetReader(fetchImpl = fetch) {
  const cache = new Map()
  return (url) => {
    if (!cache.has(url))
      cache.set(
        url,
        (async () => {
          const response = await getResponse(url, fetchImpl)
          if (response.status !== 200) throw new Error(`Image is unavailable at ${url}`)
          return Buffer.from(await response.arrayBuffer())
        })(),
      )
    return cache.get(url)
  }
}

export async function liveManifest(fetchImpl = fetch) {
  const response = await getResponse(`${ORIGIN}/sitemap.xml`, fetchImpl)
  if (INDEXNOW_ALLOW_FIRST_PUBLICATION && [404, 410].includes(response.status)) {
    const homepage = await getResponse(`${ORIGIN}/`, fetchImpl)
    if ([404, 410].includes(homepage.status)) return { version: 1, origin: ORIGIN, pages: {} }
    throw new Error("Refusing an empty baseline: the homepage is already published")
  }
  if (response.status !== 200)
    throw new Error(`Expected HTTP 200 for the live sitemap; received ${response.status}`)
  const urls = sitemapUrls(await response.text())
  const readAsset = liveAssetReader(fetchImpl)
  const fingerprints = await mapConcurrent(urls, async (url) => [
    url,
    await pageFingerprint(await liveText(url, fetchImpl), url, readAsset),
  ])
  return { version: 1, origin: ORIGIN, pages: Object.fromEntries(fingerprints) }
}

export async function buildManifest(directory) {
  const root = resolve(directory)
  const readAsset = (url) => {
    const path = resolve(root, `.${decodeURIComponent(new URL(url).pathname)}`)
    if (!path.startsWith(`${root}/`)) throw new Error("Asset escapes the build directory")
    return readFile(path)
  }
  const key = await readFile(join(root, INDEXNOW_KEY_PATH.slice(1)))
  if (!key.equals(Buffer.from(`${INDEXNOW_KEY}\n`)))
    throw new Error("Built IndexNow key does not match host configuration")
  const urls = sitemapUrls(await readFile(join(root, "sitemap.xml"), "utf8"))
  const pages = {}
  for (const url of urls) {
    const path = new URL(url).pathname
    let html
    try {
      html = await readFile(
        join(root, path === "/" ? "index.html" : `${path.slice(1)}.html`),
        "utf8",
      )
    } catch (error) {
      if (path === "/" || error.code !== "ENOENT") throw error
      html = await readFile(join(root, path.slice(1), "index.html"), "utf8")
    }
    pages[url] = await pageFingerprint(html, url, readAsset)
  }
  return { version: 1, origin: ORIGIN, pages }
}

/** Bound production GET concurrency, preserving deterministic manifest order. */
export async function mapConcurrent(values, task, limit = 6) {
  const results = new Array(values.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, values.length) }, async () => {
      while (next < values.length) {
        const index = next++
        results[index] = await task(values[index])
      }
    }),
  )
  return results
}
