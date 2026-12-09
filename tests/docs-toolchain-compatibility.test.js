import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { spawnSync } from "node:child_process"
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import test from "node:test"
import { glob } from "glob"
import matter from "gray-matter"
import { createSchema, createYoga } from "graphql-yoga"
import remarkMdxFrontmatter from "remark-mdx-frontmatter"
import { VFile } from "vfile"

const require = createRequire(import.meta.url)

test("MDX frontmatter exports equivalent YAML and TOML metadata after parser fixes", () => {
  const exportedMetadata = (type, value) => {
    const tree = { type: "root", children: [{ type, value }] }
    remarkMdxFrontmatter()(tree, new VFile())
    return tree.children.find((node) => node.type === "mdxjsEsm").data.estree
  }
  const yaml = exportedMetadata(
    "yaml",
    "title: Record evaluation\npublished: true\ntags: [core, repeatable]\n",
  )
  const toml = exportedMetadata(
    "toml",
    'title = "Record evaluation"\npublished = true\ntags = ["core", "repeatable"]\n',
  )
  assert.equal(yaml.body[0].type, "ExportNamedDeclaration")
  assert.equal(yaml.body[0].declaration.declarations[0].id.name, "frontmatter")
  const yamlProperties = yaml.body[0].declaration.declarations[0].init.properties
  const tomlProperties = toml.body[0].declaration.declarations[0].init.properties
  const propertyName = (property) => property.key.name || property.key.value
  // Patched TOML objects intentionally have no prototype. MDX preserves that
  // hardening as __proto__: null while exporting the same public metadata.
  const prototype = tomlProperties.find((property) => propertyName(property) === "__proto__")
  assert.equal(prototype.value.value, null)
  assert.deepEqual(
    tomlProperties.filter((property) => propertyName(property) !== "__proto__"),
    yamlProperties,
  )
})

test("Zudoku-style discovery preserves localized pages and excludes tool/build directories", async () => {
  const root = await mkdtemp(join(tmpdir(), "form0-docs-{glob}-"))
  try {
    for (const path of [
      "pages/quickstart.mdx",
      "pages/es/quickstart.mdx",
      "node_modules/ignored.mdx",
      "dist/ignored.mdx",
      ".git/ignored.mdx",
    ]) {
      const file = join(root, path)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, "# Documentation\n")
    }
    const files = await glob("**/*.{md,mdx}", {
      cwd: root,
      root,
      ignore: ["**/node_modules/**", "**/.git/**", "**/dist/**"],
      absolute: false,
      posix: true,
    })
    assert.deepEqual(files.sort(), ["pages/es/quickstart.mdx", "pages/quickstart.mdx"])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("frontmatter retains YAML parsing and serialization after dependency fixes", () => {
  const source = `---
title: Record evaluation
description: |
  Validate closed rows.
  Preserve accepted values.
tags: [core, repeatable]
enabled: true
---
## Preparation
`
  const parsed = matter(source)
  assert.deepEqual(parsed.data, {
    title: "Record evaluation",
    description: "Validate closed rows.\nPreserve accepted values.\n",
    tags: ["core", "repeatable"],
    enabled: true,
  })
  assert.deepEqual(matter(matter.stringify(parsed.content, parsed.data)).data, parsed.data)
})

test("js-yaml's legacy CLI remains compatible with patched argparse", () => {
  const matterRequire = createRequire(require.resolve("gray-matter"))
  const cli = matterRequire.resolve("js-yaml/bin/js-yaml.js")
  const result = spawnSync(process.execPath, [cli], {
    input: "title: Record evaluation\nrows: [0, 1]\n",
    encoding: "utf8",
  })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(result.stdout), { title: "Record evaluation", rows: [0, 1] })
})

test("Zudoku's GraphQL dependencies still execute a query through Yoga", async () => {
  const yoga = createYoga({
    logging: false,
    graphiql: false,
    schema: createSchema({
      typeDefs: "type Query { documentation(locale: String!): String! }",
      resolvers: { Query: { documentation: (_, { locale }) => `docs:${locale}` } },
    }),
  })
  const response = await yoga.fetch("http://docs.invalid/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      query: "query Docs($locale: String!) { documentation(locale: $locale) }",
      variables: { locale: "fr" },
    }),
  })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { data: { documentation: "docs:fr" } })
})
