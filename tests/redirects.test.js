import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import test from "node:test"

import { REDIRECTS } from "../src/navigation/redirects.js"

const pageExists = (route) =>
  [".md", ".mdx"].some((extension) =>
    existsSync(new URL(`../pages${route}${extension}`, import.meta.url)),
  )

test("every redirect target is an existing page", () => {
  for (const { to } of REDIRECTS) assert.ok(pageExists(to), `missing redirect target ${to}`)
})

test("no redirect source shadows an existing page", () => {
  for (const { from } of REDIRECTS.filter(({ from }) => from !== "/"))
    assert.ok(!pageExists(from), `redirect source ${from} is still a page`)
})

test("redirect sources are unique", () => {
  const sources = REDIRECTS.map(({ from }) => from)
  assert.equal(new Set(sources).size, sources.length)
})
