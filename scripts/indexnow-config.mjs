// Public host-verification key, not a credential. Each host owns separate state.
export const SITE_ORIGIN = "https://docs.form0.dev"
export const INDEXNOW_KEY = "1b4c96ff2ee0f6523d0b94fda96f909c"
export const INDEXNOW_KEY_PATH = `/${INDEXNOW_KEY}.txt`
export const INDEXNOW_BUILD_DIRECTORY = "dist"
export const INDEXNOW_STATE_DIRECTORY = ".local/state/form0-docs-zudoku/indexnow"
export const INDEXNOW_DOCUMENTATION = true
// Only this not-yet-published host may baseline a confirmed 404/410 deployment.
export const INDEXNOW_ALLOW_FIRST_PUBLICATION = false
