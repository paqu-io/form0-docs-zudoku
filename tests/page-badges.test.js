import assert from "node:assert/strict"
import test from "node:test"

import { badgesForPath } from "../src/navigation/page-badges.js"

test("documentation pages do not show scope badges", () => {
  for (const path of [
    "/getting-started/quickstart",
    "/cli/reform/sync-forms",
    "/cli/ai-authoring/overview",
    "/starter-apps/react-vite/create-run",
    "/starter-apps/react-native-expo/create-run",
    "/core/schema/form",
    "/core/fields/catalog",
    "/core/builtins/calculations-expressions/round",
    "/core/builtins/calculations-expressions/dateadd",
    "/core/builtins/events/on",
    "/bindings/react/form-renderer",
    "/bindings/react-native/form-renderer",
    "/connectors/postgresql/setup",
    "/connectors/sqlite/storage",
    "/exporters/overview",
    "/exporters/ifc",
  ]) {
    for (const prefix of ["", "/es", "/fr", "/it"]) {
      assert.deepEqual(badgesForPath(`${prefix}${path}`), [], `${prefix}${path}`)
    }
  }
})

test("guides show the stack they use", () => {
  for (const path of ["/guides/case-intake-form", "/guides/add-form-to-react-app"]) {
    for (const prefix of ["", "/es", "/fr", "/it"]) {
      assert.deepEqual(badgesForPath(`${prefix}${path}`), ["React", "Vite"])
    }
  }
})

test("unknown routes have no badges", () => {
  assert.deepEqual(badgesForPath("/api"), [])
  assert.deepEqual(badgesForPath("/getting-started/how-form0-compares"), [])
  assert.deepEqual(badgesForPath("/it/getting-started/how-form0-compares"), [])
  assert.deepEqual(badgesForPath("/getting-started/vision-and-direction"), [])
  assert.deepEqual(badgesForPath("/es/getting-started/vision-and-direction"), [])
})
