const doc = (file, label, options = {}) => ({ type: "doc", file, label, ...options })

const category = (label, items, options = {}) => ({
  type: "category",
  label,
  items,
  ...options,
})

const calculationDocs = [
  ["if", "IF"],
  ["and", "AND"],
  ["or", "OR"],
  ["count", "COUNT"],
  ["counta", "COUNTA"],
  ["countblank", "COUNTBLANK"],
  ["array", "ARRAY"],
  ["abs", "ABS"],
  ["ceiling", "CEILING"],
  ["cos", "COS"],
  ["sin", "SIN"],
  ["round", "ROUND"],
  ["repeatablesum", "REPEATABLESUM"],
  ["repeatablevalues", "REPEATABLEVALUES"],
  ["dateadd", "DATEADD", { badge: { label: "New", color: "purple" } }],
  ["days", "DAYS", { badge: { label: "New", color: "purple" } }],
  ["upper", "UPPER"],
  ["choicevalue", "CHOICEVALUE"],
  ["choicelabel", "CHOICELABEL"],
  ["choicevalues", "CHOICEVALUES"],
  ["choicelabels", "CHOICELABELS"],
  ["hasother", "HASOTHER"],
  ["other", "OTHER"],
  ["datanames", "DATANAMES", { badge: { label: "New", color: "purple" } }],
  ["setresult", "SETRESULT"],
  ["eval", "EVAL"],
].map(([slug, label, options]) =>
  doc(`core/builtins/calculations-expressions/${slug}`, label, options),
)

const eventDocs = [
  ["on", "ON"],
  ["off", "OFF"],
  ["alert", "ALERT"],
  ["messagebox", "MESSAGEBOX"],
  ["setvalue", "SETVALUE"],
  ["invalid", "INVALID"],
].map(([slug, label]) => doc(`core/builtins/events/${slug}`, label))

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value
  Object.values(value).forEach(deepFreeze)
  return Object.freeze(value)
}

const documentationItems = [
  category(
    "Getting Started",
    [
      doc("getting-started/quickstart", "Quickstart"),
      doc("getting-started/schema-edit", "Edit your first schema"),
      doc("getting-started/how-form0-compares", "How form0 compares"),
      doc("getting-started/vision-and-direction", "Vision and direction"),
      doc("getting-started/upgrade-notes", "Upgrade notes"),
    ],
    { icon: "nav-sparkles" },
  ),
  category(
    "CLI",
    [
      doc("cli/overview", "Overview"),
      doc("cli/install-update", "Install and update"),
      doc("cli/initialize-project", "Initialize a project"),
      doc("cli/interactive-shell", "Interactive shell"),
      category("AI authoring", [
        doc("cli/ai-authoring/overview", "Overview", {
          badge: { label: "Preview", color: "yellow" },
        }),
        doc("cli/ai-authoring/getting-started", "Getting started"),
        doc("cli/ai-authoring/providers-models", "Providers and models"),
        doc("cli/ai-authoring/authoring-workflow", "Authoring workflow"),
        doc("cli/ai-authoring/fill-in-forms", "Fill in forms with AI"),
        doc("cli/ai-authoring/commands-status", "Commands and status"),
        doc("cli/ai-authoring/privacy-security", "Privacy and security"),
        doc("cli/ai-authoring/limitations-troubleshooting", "Limitations and troubleshooting"),
      ]),
      category("Working with schemas", [
        doc("cli/schemas/load-edit", "Load and edit schemas"),
        doc("cli/schemas/validate-preview", "Validate and preview"),
        doc("cli/schemas/run-values", "Run with values"),
        doc("cli/schemas/watch-test", "Watch and test"),
        doc("cli/schemas/import-export-csv", "Import and export CSV"),
      ]),
      doc("cli/fill-in-forms", "Fill in forms", {
        badge: { label: "Preview", color: "yellow" },
      }),
      category("Local development", [
        doc("cli/local-development/live-preview", "Live preview server"),
        doc("cli/local-development/app-development-servers", "App development servers"),
      ]),
      doc("cli/project-configuration", "Project configuration"),
      doc("cli/connector-management", "Connector management"),
      category("reform integration", [
        doc("cli/reform/sign-in-organization", "Sign in and select an organization"),
        doc("cli/reform/sync-forms", "Sync forms"),
      ]),
      doc("cli/command-reference", "Command reference"),
      doc("cli/troubleshooting", "Troubleshooting"),
      doc("cli/security", "Security"),
    ],
    { icon: "nav-terminal" },
  ),
  category(
    "Starter apps",
    [
      doc("starter-apps/overview", "Overview"),
      category(
        "React + Vite",
        [
          doc("starter-apps/react-vite/create-run", "Create and run"),
          doc(
            "starter-apps/react-vite/project-structure-configuration",
            "Project structure and configuration",
          ),
          doc(
            "starter-apps/react-vite/forms-routes-presentations",
            "Forms, routes, and presentations",
          ),
          doc("starter-apps/react-vite/renderers-themes-styling", "Renderers, themes, and styling"),
          doc("starter-apps/react-vite/submissions-connectors", "Submissions and connectors"),
          doc("starter-apps/react-vite/build-deployment", "Build and deployment"),
          doc("starter-apps/react-vite/troubleshooting", "Troubleshooting"),
        ],
        { icon: "nav-react" },
      ),
      category(
        "React Native + Expo",
        [
          doc("starter-apps/react-native-expo/create-run", "Create and run"),
          doc(
            "starter-apps/react-native-expo/project-structure-configuration",
            "Project structure and configuration",
          ),
          doc(
            "starter-apps/react-native-expo/forms-screens-navigation",
            "Forms, screens, and navigation",
          ),
          doc(
            "starter-apps/react-native-expo/renderers-themes-fonts-images",
            "Renderers, themes, fonts, and images",
          ),
          doc(
            "starter-apps/react-native-expo/device-development-networking",
            "Device development and networking",
          ),
          doc(
            "starter-apps/react-native-expo/local-storage-submissions",
            "Local storage and submissions",
          ),
          doc("starter-apps/react-native-expo/build-distribution", "Build and distribution"),
          doc("starter-apps/react-native-expo/troubleshooting", "Troubleshooting"),
        ],
        { icon: "nav-react-native" },
      ),
    ],
    { icon: "nav-layout-template" },
  ),
  category(
    "Core",
    [
      doc("core/overview", "Overview"),
      doc("core/concepts", "Concepts"),
      category("How the engine works", [
        doc("core/engine/evaluation-cycle", "Evaluation cycle"),
        doc("core/engine/value-updates", "Value updates and normalization"),
        doc("core/engine/calculations-dependencies", "Calculations and dependencies"),
        doc("core/engine/parent-child-scopes", "Parent and child scopes"),
        doc("core/engine/events-operations", "Events and operations"),
      ]),
      category("Schema", [
        doc("core/schema/form", "Form object"),
        doc("core/schema/elements", "Elements and nesting"),
        doc("core/schema/conditions-operators", "Conditions and operators"),
        doc("core/schema/validation", "Schema validation"),
      ]),
      category("Fields", [
        doc("core/fields/catalog", "Field catalog"),
        doc("core/fields/common-attributes", "Common attributes"),
        doc("core/fields/input-fields", "Input fields"),
        doc("core/fields/computed-fields", "Computed fields"),
        doc("core/fields/media-fields", "Media fields"),
        doc("core/fields/containers", "Containers"),
        doc("core/fields/meta-fields", "Meta fields"),
      ]),
      category("Building plans", [
        doc("core/building-plans/overview", "Overview"),
        doc("core/building-plans/add-to-a-form", "Add a plan to a form"),
        doc("core/building-plans/walls-and-rooms", "Walls and rooms"),
        doc("core/building-plans/doors-and-windows", "Doors and windows"),
        doc("core/building-plans/columns-and-beams", "Columns and beams"),
        doc("core/building-plans/views", "Plan, Front and 3D"),
        doc("core/building-plans/units", "Metres, or feet and inches"),
        doc("core/building-plans/commands", "Commands"),
        doc("core/building-plans/saved-record", "What a plan saves"),
      ]),
      category("Builtins", [
        doc("core/builtins/index", "Builtins overview"),
        category("Calculations & expressions", [
          doc("core/builtins/calculations-expressions-overview", "Overview"),
          ...calculationDocs,
        ]),
        category("Events", [doc("core/builtins/events-overview", "Overview"), ...eventDocs]),
      ]),
      doc("core/ai-metadata", "AI metadata", {
        badge: { label: "Preview", color: "yellow" },
      }),
      doc("core/security", "Executable schema security"),
      doc("core/output-records", "Output and records"),
      doc("core/form-commands", "Commands for applications"),
    ],
    { icon: "nav-cpu" },
  ),
  category(
    "Bindings",
    [
      doc("bindings/overview", "Overview"),
      doc("bindings/values-saving", "Values and saving"),
      doc("bindings/events", "Events in your application"),
      doc("bindings/engine-options", "Engine options and diagnostics"),
      category(
        "React",
        [
          doc("bindings/react/install-render", "Install and render"),
          doc("bindings/react/form-renderer", "FormRenderer"),
          category("Field renderers", [
            doc("bindings/react/built-in-renderers", "Built-in renderers"),
            doc("bindings/react/custom-renderers", "Custom renderers"),
          ]),
          category("Presentation", [
            doc("bindings/react/modes-placement-navigation", "Modes, placement, and navigation"),
            doc("bindings/react/themes-styling", "Themes and styling"),
          ]),
          doc("bindings/react/building-plans", "Building plans"),
          doc("bindings/react/workers-performance", "Workers and performance"),
          doc("bindings/react/api-reference", "API reference"),
          doc("bindings/react/troubleshooting", "Troubleshooting"),
        ],
        { icon: "nav-react" },
      ),
      category(
        "React Native",
        [
          doc("bindings/react-native/install-render", "Install and render"),
          doc("bindings/react-native/form-renderer", "FormRenderer"),
          category("Field renderers", [
            doc("bindings/react-native/built-in-renderers", "Built-in renderers"),
            doc("bindings/react-native/custom-renderers", "Custom renderers"),
          ]),
          category("Presentation", [
            doc("bindings/react-native/modes-navigation", "Modes and navigation"),
            doc("bindings/react-native/themes-assets", "Themes, fonts, and images"),
          ]),
          doc("bindings/react-native/building-plans", "Building plans"),
          doc("bindings/react-native/mobile-integration", "Mobile integration"),
          doc("bindings/react-native/api-reference", "React Native API reference"),
          doc("bindings/react-native/troubleshooting", "React Native troubleshooting"),
        ],
        { icon: "nav-react-native" },
      ),
    ],
    { icon: "nav-blocks" },
  ),
  category(
    "Connectors",
    [
      doc("connectors/overview", "Overview"),
      doc("connectors/choose", "Choosing a connector"),
      {
        type: "link",
        label: "Connector management",
        to: "/cli/connector-management",
      },
      doc("connectors/direct-integration", "Direct integration"),
      category(
        "PostgreSQL",
        [
          doc("connectors/postgresql/setup", "Setup and configuration"),
          doc("connectors/postgresql/storage", "Storage model and operations"),
        ],
        { icon: "nav-postgresql" },
      ),
      category(
        "SQLite",
        [
          doc("connectors/sqlite/setup", "Setup and configuration"),
          doc("connectors/sqlite/storage", "Storage model and operations"),
        ],
        { icon: "nav-sqlite" },
      ),
      doc("connectors/security", "Security and data responsibility"),
      doc("connectors/troubleshooting", "Troubleshooting"),
    ],
    { icon: "nav-plug" },
  ),
  category(
    "Exporters",
    [
      doc("exporters/overview", "Overview"),
      doc("exporters/ifc", "IFC", { icon: "nav-building" }),
      doc("exporters/bot", "BOT", { icon: "nav-link" }),
    ],
    {
      icon: "nav-file-output",
    },
  ),
  category(
    "Useful Links",
    [
      {
        type: "link",
        icon: "nav-book",
        label: "Zudoku Docs",
        to: "https://zudoku.dev/docs/",
      },
    ],
    { collapsible: false, icon: "nav-link" },
  ),
]

const guidesItems = [
  doc("guides/case-intake-form", "Build a case intake form"),
  doc("guides/add-form-to-react-app", "Add a form to an existing React app"),
  doc("guides/survey-a-house", "Survey a house with a building plan"),
]

export const navigationDefinition = deepFreeze([
  category("Documentation", documentationItems),
  category("Guides", guidesItems),
])
