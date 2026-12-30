// KEEP IN SYNC: this SVG has a Mermaid twin inside <EngineDiagram name="plan-defaults"> in
// pages/core/building-plans/add-to-a-form.mdx (and the es/fr/it copies, which must stay identical).
// When you change boxes, arrows, or labels here, update that Mermaid fence too.
// See "Diagrams" in CONTRIBUTING.md.

import { ArrowMarkers, diagramStyle as s } from "./diagram-style.jsx"

/**
 * A box with a title, the answer it holds, and where the answer comes from.
 * @param {{ x: number, y: number, title: string, value: string, note: string, own?: boolean }} props
 */
function AnswerBox({ x, y, title, value, note, own = false }) {
  return (
    <g>
      <rect x={x} y={y} width="250" height="54" rx="6" style={own ? s.frame : s.box} />
      <text x={x + 14} y={y + 32} style={s.title}>
        {title}
      </text>
      <text x={x + 74} y={y + 23} style={{ ...s.text, fontWeight: 600 }}>
        {value}
      </text>
      <text x={x + 74} y={y + 41} style={own ? s.labelAccent : s.sub}>
        {note}
      </text>
    </g>
  )
}

/**
 * One answer on the floor fills in its walls; a wall can still have its own.
 * @param {{ label: (key: string) => string, ariaLabel: string }} props
 */
export function PlanDefaultsDiagram({ label, ariaLabel }) {
  const arrow = "url(#pd-arrow)"
  const faded = { ...s.wire, stroke: "var(--muted-foreground)", strokeDasharray: "5 4" }

  return (
    <svg
      viewBox="0 0 720 222"
      role="img"
      aria-label={ariaLabel}
      style={{ width: "100%", minWidth: 600, height: "auto" }}
    >
      <ArrowMarkers prefix="pd" />

      <rect x="10" y="66" width="230" height="90" rx="7" style={s.box} />
      <text x="26" y="90" style={{ ...s.text, fontWeight: 600 }}>
        {label("floor")}
      </text>
      <text x="26" y="112" style={s.sub}>
        {label("question")}
      </text>
      <text x="26" y="137" style={{ ...s.text, fontWeight: 600 }}>
        {label("brick")}
      </text>

      <path d="M240 111 C 340 111, 340 37, 456 37" markerEnd={arrow} style={s.wire} />
      <path d="M240 111 L 456 111" markerEnd={arrow} style={s.wire} />
      <path d="M240 111 C 340 111, 340 185, 456 185" style={faded} />

      <AnswerBox x={460} y={10} title="W1" value={label("brick")} note={label("floorDefault")} />
      <AnswerBox x={460} y={84} title="W2" value={label("brick")} note={label("floorDefault")} />
      <AnswerBox x={460} y={158} title="W3" value={label("timber")} note={label("ownAnswer")} own />
    </svg>
  )
}
