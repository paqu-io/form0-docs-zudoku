import { stripLocalePrefix } from "./localize-navigation.js"

const GUIDE_BADGES = new Map([
  ["guides/case-intake-form", ["React", "Vite"]],
  ["guides/add-form-to-react-app", ["React", "Vite"]],
])

const normalizePath = (pathname) => stripLocalePrefix(pathname || "").replace(/^\/+|\/+$/g, "")

export function badgesForPath(pathname) {
  // Reference pages already have section/sidebar context; only guides need stack tags.
  return GUIDE_BADGES.get(normalizePath(pathname)) || []
}
