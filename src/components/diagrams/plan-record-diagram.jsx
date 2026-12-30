// KEEP IN SYNC: this SVG has a Mermaid twin inside <EngineDiagram name="plan-record"> in
// pages/core/building-plans/saved-record.mdx (and the es/fr/it copies, which must stay identical).
// When you change rows or labels here, update that Mermaid fence too.
// See "Diagrams" in CONTRIBUTING.md.

import { diagramStyle as s } from "./diagram-style.jsx"

const ROW = 34
const INDENT = 34

/** The rows of a saved plan: name, depth, the index of the row it's inside. */
const ROWS = [
  { name: "floors", depth: 0 },
  { name: "physical_walls", depth: 1, parent: 0, accent: true },
  { name: "wall_sides", depth: 2, parent: 1 },
  { name: "doors", depth: 2, parent: 1 },
  { name: "windows", depth: 2, parent: 1 },
  { name: "wall_beams", depth: 2, parent: 1 },
  { name: "rooms", depth: 1, parent: 0 },
  { name: "walls", depth: 2, parent: 6, accent: true },
  { name: "columns", depth: 2, parent: 6 },
  { name: "beams", depth: 2, parent: 6 },
  { name: "objects", depth: 2, parent: 6 },
]

const left = ({ depth }) => 10 + depth * INDENT
const top = (index) => 8 + index * ROW

/**
 * The rows a plan saves, one inside the other.
 * @param {{ label: (key: string) => string, ariaLabel: string }} props
 */
export function PlanRecordDiagram({ label, ariaLabel }) {
  return (
    <svg
      viewBox={`0 0 720 ${ROWS.length * ROW + 10}`}
      role="img"
      aria-label={ariaLabel}
      style={{ width: "100%", minWidth: 600, height: "auto" }}
    >
      {ROWS.map(({ name, parent }, index) =>
        parent === undefined ? null : (
          <path
            key={name}
            d={`M${left(ROWS[parent]) + 14} ${top(parent) + 26} V ${top(index) + 13} H ${left(ROWS[index])}`}
            style={{ ...s.wire, stroke: "var(--muted-foreground)", strokeWidth: 1 }}
          />
        ),
      )}
      {ROWS.map((row, index) => (
        <g key={row.name}>
          <rect
            x={left(row)}
            y={top(index)}
            width="132"
            height="26"
            rx="5"
            style={row.accent ? s.frame : s.box}
          />
          <text x={left(row) + 12} y={top(index) + 17} style={s.code}>
            {row.name}
          </text>
          <text x="236" y={top(index) + 17} style={row.accent ? s.labelAccent : s.sub}>
            {label(row.name)}
          </text>
        </g>
      ))}
    </svg>
  )
}
