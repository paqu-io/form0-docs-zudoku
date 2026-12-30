import { useUrlLocale } from "../hooks/use-locale-path.js"
import { t } from "../utils/i18n.js"
import { CalculationOrderDiagram } from "./diagrams/calculation-order-diagram.jsx"
import { DoorOpeningsDiagram } from "./diagrams/door-openings-diagram.jsx"
import { EvaluationCycleDiagram } from "./diagrams/evaluation-cycle-diagram.jsx"
import { PlanDefaultsDiagram } from "./diagrams/plan-defaults-diagram.jsx"
import { PlanRecordDiagram } from "./diagrams/plan-record-diagram.jsx"
import { RepeatableScopeDiagram } from "./diagrams/repeatable-scope-diagram.jsx"
import { SharedWallDiagram } from "./diagrams/shared-wall-diagram.jsx"

const DIAGRAMS = {
  "evaluation-cycle": { key: "evaluationCycle", Component: EvaluationCycleDiagram },
  "calculation-order": { key: "calculationOrder", Component: CalculationOrderDiagram },
  "repeatable-scope": { key: "repeatableScope", Component: RepeatableScopeDiagram },
  "plan-defaults": { key: "planDefaults", Component: PlanDefaultsDiagram },
  "shared-wall": { key: "sharedWall", Component: SharedWallDiagram },
  "door-openings": { key: "doorOpenings", Component: DoorOpeningsDiagram },
  "plan-record": { key: "planRecord", Component: PlanRecordDiagram },
}

/**
 * Renders a translated, prerendered SVG diagram for the Core pages.
 *
 * Pages wrap a ```mermaid fence inside this component. The fence is intentionally not rendered:
 * it only exists so the published Markdown (`.md`, `llms-full.txt`, "Copy page") carries a
 * text version of the diagram. Keep it in sync with the SVG when either changes; see
 * "Diagrams" in CONTRIBUTING.md.
 *
 * @param {{ name: keyof typeof DIAGRAMS, children?: import("react").ReactNode }} props
 */
export function EngineDiagram({ name }) {
  const locale = useUrlLocale()
  const diagram = DIAGRAMS[name]

  if (!diagram) {
    throw new Error(`EngineDiagram: unknown diagram "${name}"`)
  }

  const { key, Component } = diagram
  const label = (labelKey) => t(`docs.diagrams.${key}.${labelKey}`, {}, { locale })

  return (
    <figure className="my-6">
      <div className="overflow-x-auto rounded-lg border bg-card p-4">
        <Component label={label} ariaLabel={label("ariaLabel")} />
      </div>
      <figcaption className="mt-2 text-sm text-muted-foreground">{label("caption")}</figcaption>
    </figure>
  )
}
