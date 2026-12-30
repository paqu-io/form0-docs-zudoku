// KEEP IN SYNC: this SVG has a Mermaid twin inside <EngineDiagram name="door-openings"> in
// pages/core/building-plans/doors-and-windows.mdx (and the es/fr/it copies, which must stay
// identical). When you change panels or labels here, update that Mermaid fence too.
// See "Diagrams" in CONTRIBUTING.md.

import { diagramStyle as s } from "./diagram-style.jsx"

const WALL_Y = 116
const WALL = 10
const LEAF = 62

const WALL_STYLE = { fill: "var(--muted-foreground)" }
const LEAF_STYLE = { ...s.wire, stroke: "var(--primary)", strokeWidth: 2.6 }
const ARC_STYLE = { ...s.wire, stroke: "var(--primary)", strokeDasharray: "4 3" }
const PERSON_STYLE = { fill: "var(--foreground)" }

/**
 * One door in a wall, seen from above, with the person who describes it below the wall.
 * @param {{ x: number, hinge: string, opens: string, codes: string, you: string, right?: boolean, away?: boolean }} props
 */
function Door({ x, hinge, opens, codes, you, right = false, away = false }) {
  const from = x + 64
  const to = from + LEAF
  const hingeX = right ? to : from
  const handleX = right ? from : to
  const face = away ? WALL_Y : WALL_Y + WALL
  const tip = away ? face - LEAF : face + LEAF
  const sweep = right === away ? 0 : 1

  return (
    <g>
      <text x={x} y="20" style={{ ...s.text, fontWeight: 600 }}>
        {hinge}
      </text>
      <text x={x} y="38" style={s.sub}>
        {opens}
      </text>
      <rect x={x} y={WALL_Y} width="64" height={WALL} style={WALL_STYLE} />
      <rect x={to} y={WALL_Y} width="64" height={WALL} style={WALL_STYLE} />
      <line x1={hingeX} y1={face} x2={hingeX} y2={tip} style={LEAF_STYLE} />
      <path
        d={`M${hingeX} ${tip} A ${LEAF} ${LEAF} 0 0 ${sweep} ${handleX} ${face}`}
        style={ARC_STYLE}
      />
      <circle cx={x + 95} cy="212" r="7" style={PERSON_STYLE} />
      <text x={x + 109} y="216" style={s.label}>
        {you}
      </text>
      <text x={x} y="244" style={s.subCode}>
        {codes}
      </text>
    </g>
  )
}

/**
 * The four ways a door can open, seen from the room of the person who answers.
 * @param {{ label: (key: string) => string, ariaLabel: string }} props
 */
export function DoorOpeningsDiagram({ label, ariaLabel }) {
  const shared = { you: label("you") }

  return (
    <svg
      viewBox="0 0 860 256"
      role="img"
      aria-label={ariaLabel}
      style={{ width: "100%", minWidth: 700, height: "auto" }}
    >
      <Door x={6} hinge={label("left")} opens={label("into")} codes="left, inward" {...shared} />
      <Door
        x={226}
        hinge={label("right")}
        opens={label("into")}
        codes="right, inward"
        right
        {...shared}
      />
      <Door
        x={446}
        hinge={label("left")}
        opens={label("away")}
        codes="left, outward"
        away
        {...shared}
      />
      <Door
        x={666}
        hinge={label("right")}
        opens={label("away")}
        codes="right, outward"
        right
        away
        {...shared}
      />
    </svg>
  )
}
