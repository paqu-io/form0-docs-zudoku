import { INDEXNOW_KEY_PATH } from "./indexnow-config.mjs"
import { SITE_ORIGIN } from "./indexnow-config.mjs"
import { verifyKey } from "./indexnow/notify.mjs"

// Read-only smoke check after production deployment. This never submits URLs.
const url = new URL(INDEXNOW_KEY_PATH, SITE_ORIGIN)

try {
  await verifyKey()
  console.log(`IndexNow key file verified at ${url}. No URLs were submitted.`)
} catch (error) {
  console.error(`IndexNow key verification failed at ${url}: ${error.message}`)
  process.exitCode = 1
}
