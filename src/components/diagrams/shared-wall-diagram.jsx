// KEEP IN SYNC: this SVG has a Mermaid twin inside <EngineDiagram name="shared-wall"> in
// pages/core/building-plans/walls-and-rooms.mdx (and the es/fr/it copies, which must stay
// identical). When you change panels or labels here, update that Mermaid fence too.
// See "Diagrams" in CONTRIBUTING.md.

import { ArrowMarkers, diagramStyle as s } from "./diagram-style.jsx"

const OUTER = 10
const HEIGHT = 96
const TOP = 44
/** The room you're in, the wall, the room behind it, when nothing has changed. */
const START = [88, 8, 72]

const WALL_STYLE = { fill: "var(--muted-foreground)" }
const ROOM_STYLE = { fill: "var(--card)" }
const SHARED_STYLE = { fill: "var(--primary)" }

/**
 * Two rooms and the wall between them.
 * @param {{ x: number, title: string, note: string[], sizes: number[], rooms: string[], by?: number }} props
 */
function Panel({ x, title, note, sizes, rooms, by = 0 }) {
  const [left, wall, right] = sizes
  const wallX = x + OUTER + left
  const face = x + OUTER + START[0] + (by < 0 ? 0 : START[1])
  const middle = TOP + OUTER + HEIGHT - 16
  const tip = by < 0 ? wallX : wallX + wall

  return (
    <g>
      <text x={x} y="24" style={{ ...s.text, fontWeight: 600 }}>
        {title}
      </text>
      <rect
        x={x}
        y={TOP}
        width={left + wall + right + OUTER * 2}
        height={HEIGHT + OUTER * 2}
        style={WALL_STYLE}
      />
      <rect x={x + OUTER} y={TOP + OUTER} width={left} height={HEIGHT} style={ROOM_STYLE} />
      <rect x={wallX} y={TOP + OUTER} width={wall} height={HEIGHT} style={SHARED_STYLE} />
      <rect x={wallX + wall} y={TOP + OUTER} width={right} height={HEIGHT} style={ROOM_STYLE} />
      <text x={x + OUTER + left / 2} y={TOP + 50} textAnchor="middle" style={s.label}>
        {rooms[0]}
      </text>
      <text x={wallX + wall + right / 2} y={TOP + 50} textAnchor="middle" style={s.label}>
        {rooms[1]}
      </text>
      {by !== 0 && (
        <line
          x1={by < 0 ? face - by + 20 : face - 32}
          y1={middle}
          x2={by < 0 ? tip + 3 : tip - 3}
          y2={middle}
          markerEnd="url(#sw-arrow)"
          style={s.wire}
        />
      )}
      {note.map((line, index) => (
        <text key={line} x={x} y={TOP + HEIGHT + OUTER * 2 + 22 + index * 16} style={s.sub}>
          {line}
        </text>
      ))}
    </g>
  )
}

/**
 * What happens to the two rooms when their shared wall is made thicker, pushed or pulled.
 * @param {{ label: (key: string) => string, ariaLabel: string }} props
 */
export function SharedWallDiagram({ label, ariaLabel }) {
  const rooms = [label("kitchen"), label("hall")]
  const note = (key) => [label(`${key}Line1`), label(`${key}Line2`)]

  return (
    <svg
      viewBox="0 0 860 208"
      role="img"
      aria-label={ariaLabel}
      style={{ width: "100%", minWidth: 700, height: "auto" }}
    >
      <ArrowMarkers prefix="sw" />
      <Panel x={6} title={label("start")} note={note("start")} sizes={START} rooms={rooms} />
      <Panel
        x={226}
        title={label("thicker")}
        note={note("thicker")}
        sizes={[88, 22, 58]}
        rooms={rooms}
      />
      <Panel
        x={446}
        title={label("push")}
        note={note("push")}
        sizes={[104, 8, 56]}
        rooms={rooms}
        by={16}
      />
      <Panel
        x={666}
        title={label("pull")}
        note={note("pull")}
        sizes={[64, 32, 72]}
        rooms={rooms}
        by={-24}
      />
    </svg>
  )
}
