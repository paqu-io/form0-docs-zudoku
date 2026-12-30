import {
  ArrowLeftRight,
  ArrowUpDown,
  Grid2x2,
  Layers,
  LogIn,
  Maximize2,
  MousePointer2,
  Pin,
  Redo2,
  Scissors,
  SlidersHorizontal,
  Square,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "zudoku/icons"

/**
 * An icon form0 draws itself, on the 24-unit grid of the others. The paths are those of
 * `src/building-plan/toolbar/plan-icons.jsx` in form0-react, and the door is the one its version of
 * lucide-react has: change them here when they change there.
 */
function drawnIcon(...paths) {
  return function DrawnIcon(props) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        {paths.map((path) => (
          <path key={path} d={path} />
        ))}
      </svg>
    )
  }
}

/** By what the button does in form0, not by what the icon shows. */
const ICONS = {
  // The tools of a building plan
  select: MousePointer2,
  "clear-selection": X,
  "draw-room": Square,
  wall: drawnIcon("M3 7.5h18v9H3z", "M9 7.5l-6 6", "M16 7.5l-9 9", "M21 9.5l-7 7"),
  "add-column": drawnIcon("M5 5h14v14H5z", "M5 5l14 14", "M19 5 5 19"),
  beam: drawnIcon("M2 7.5h20", "M2 16.5h20", "M5 7.5v9", "M19 7.5v9"),
  "add-door": drawnIcon(
    "M11 20H2",
    "M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z",
    "M11 4H8a2 2 0 0 0-2 2v14",
    "M14 12h.01",
    "M22 20h-3",
  ),
  "add-window": Grid2x2,
  split: Scissors,
  rejoin: drawnIcon("M2 12h7", "M15 12h7", "M9 6v12", "M15 6v12"),
  "pin-walls": Pin,
  // The other buttons around a building plan
  undo: Undo2,
  redo: Redo2,
  show: Layers,
  "zoom-in": ZoomIn,
  "zoom-out": ZoomOut,
  "fit-plan": Maximize2,
  "flip-hinges": ArrowLeftRight,
  "flip-swing": ArrowUpDown,
  // Only on a phone
  open: LogIn,
  remove: Trash2,
  details: SlidersHorizontal,
}

/**
 * The icon of a button in form0, so readers recognize it on their screen. It is hidden from screen
 * readers: write the button's name, or what it does, right after it. See "Icons" in CONTRIBUTING.md.
 *
 * @param {{ name: keyof typeof ICONS }} props
 */
export function UiIcon({ name }) {
  const Icon = ICONS[name]

  if (!Icon) {
    throw new Error(`UiIcon: unknown icon "${name}"`)
  }

  return (
    <Icon
      aria-hidden="true"
      focusable="false"
      className="inline-block size-[1.15em] align-[-0.2em]"
      strokeWidth={1.75}
    />
  )
}
