# ViewSpec Reference (`defineSpecUi`)

Declarative, Zod-validated UI contract for `mcp-projector`. Prefer `defineSpecUi(spec, opts)` over hand-written HTML for dashboards, tables, filters, forms, and inspectors; use `defineUi` only when you need bespoke HTML layout.

To print the exact machine-readable JSON Schema (draft 2020-12) at any time:

```bash
npx mcp-projector spec
```

Or in TypeScript: `import { specJsonSchema, ViewSpecSchema } from "mcp-projector"`.

---

## Top-level `ViewSpec` & `SpecUiOptions`

```ts
import { defineSpecUi, themes } from "mcp-projector";

export const ui = defineSpecUi(
  {
    name: "jobs",                      // required: short id (ui://<name>/app.html, open_<name>_in_browser)
    title: "Background Jobs",          // required: page header h1
    description: "Live queue state",   // optional: subtitle
    live: true,                        // optional: pulsing green Live dot before description
    themeToggle: true,                 // optional: default true; false hides system/light/dark switch
    maxWidth: 960,                     // optional: px max-width container (default 880)
    reads: ["list_jobs"],              // required (min 1): read-only MCP tools called in parallel on sync
    actions: [                         // optional: buttons rendered on the right of the Header
      { label: "New job", icon: "plus", opens: "new-job" },
    ],
    body: [ /* NodeSpec[] */ ],        // required: ordered list of UI nodes
    summary: [ /* NodeSpec[] */ ],     // optional: short body shown instead of `body` (no actions) when params.view is "summary", as on a multi-target host's home page (docs/host.md)
  },
  {
    attachTo: ["list_jobs"],           // optional: MCP Apps resourceUri hint
    poll: 5,                           // optional: seconds between checks (default 5)
    css: themes.terminal,              // optional: themes.terminal | themes.pop | custom CSS
    parse: {                           // optional: map text-only read tool results into structured objects
      list_jobs: (r) => ({ jobs: parseText(r.content?.[0]?.text ?? "") }),
    },
    web: {                             // optional: hosting config (see docs/web-mode.md)
      origin: process.env.UI_ORIGIN,
      secret: process.env.UI_SECRET,
      mcp: "http://127.0.0.1:3000/mcp",
    },
  },
);
```

Each read tool in `reads` is called through the server's `tools/call` handler as the current viewer. Its `structuredContent` (or the parser in `parse` for that tool) is stored under `data[tool]`, so a tool `list_jobs` returning `{ jobs: [...] }` is referenced at path `"list_jobs.jobs"`.

---

## Dynamic References (`RefSpec`)

Use references instead of JavaScript expressions:

| Ref | Resolves to | Example |
|---|---|---|
| `{ $data: "tool.path" }` | Dot-path inside read-tool results | `{ $data: "get_state.progress" }` |
| `{ $param: "key" }` | Current browser view param (URL-synced in web mode) | `{ $param: "env" }` |
| `{ $row: "field" }` | Field on current table row or bound `drawer` item (`"."` = whole object) | `{ $row: "id" }`, `{ $row: "." }` |
| `{ $count: "tool.arr", where? }` | Length of array at dot-path, optionally filtered by `where` | `{ $count: "list_jobs.jobs", where: { status: "bad" } }` |

`where` ignores `undefined`, `""`, and `"all"`, so a select param defaulting to `"all"` filters cleanly without conditional logic.

---

## Actions (`ActionSpec`)

Used in top-level `actions`, `card.actions`, `toolbar` buttons, `table.rowActions`, `empty.action`, and `drawer.actions`.

```ts
// Call an MCP tool (args keep JSON types; supports RefSpec values)
{ label: "Retry", icon: "refresh", tool: "retry_job", args: { id: { $row: "id" } } }

// Destructive tool with built-in confirmation dialog
{ label: "Delete", icon: "trash", variant: "danger", confirm: "Delete this job?", tool: "delete_job", args: { id: { $row: "id" } } }

// Update URL-synced view params and open a Drawer/Dialog
{ label: "Inspect", variant: "ghost", size: "sm", set: { selected: { $row: "id" } }, opens: "job-drawer" }
```

Props: `label?`, `icon?`, `ariaLabel?`, `variant?` (`"primary" | "secondary" | "ghost" | "danger"`), `size?` (`"sm" | "md"`), `disabled?`, `tool?`, `args?`, `set?`, `opens?`, `close?`, `confirm?`.

Built-in icons (`IconName`): `plus`, `check`, `x`, `more`, `chevron`, `down`, `search`, `trash`, `pin`, `external`, `refresh`, `sun`, `moon`, `monitor`.

Tones (`Tone`): `"neutral" | "ok" | "warn" | "bad" | "info"`.

---

## Node Catalog (`NodeSpec`)

### Data & Tables

- **`stats`** — Responsive metric card grid.
  ```ts
  { type: "stats", min: 160, items: [{ label: "Failed", value: { $count: "list_jobs.jobs", where: { status: "bad" } }, delta: "Last 24h", tone: "bad" }] }
  ```
- **`table`** — Keyed table (`id` and `rowKey` required) with optional filtering, search, pagination, badges, progress bars, and row actions. Use `source` (dot-path to array) or static `rows`.
  ```ts
  {
    type: "table",
    id: "jobs",
    source: "list_jobs.jobs",
    rowKey: "id",
    where: { env: { $param: "env" } },
    search: { param: "q", fields: ["name"] },
    pageSize: 20,
    pageParam: "page",
    columns: [
      { label: "#", field: "id", render: "mono", width: "48px" },
      { label: "Job", field: "name", render: "bold" },
      { label: "Status", field: "status", render: "badge", dot: true, toneMap: { ok: "ok", bad: "bad" }, labelMap: { ok: "Healthy", bad: "Failed" } },
      { label: "Progress", field: "progress", render: "progress", width: "130px" },
    ],
    rowActions: [
      { label: "Inspect", variant: "ghost", size: "sm", set: { job: { $row: "id" } }, opens: "job-drawer" },
      { icon: "trash", ariaLabel: "Delete", variant: "ghost", size: "sm", tool: "delete_job", args: { id: { $row: "id" } }, confirm: "Delete job?" },
    ],
    empty: { title: "No jobs", description: "Ask your assistant to queue one." },
  }
  ```
  Column `render` modes: `"text"` (default), `"bold"`, `"mono"`, `"badge"` (`toneMap`, `labelMap`, `dot`, `outline`), `"progress"` (`toneMap`).
- **`kv`** — Key-value list (`cols: 1` hairline rows by default; `cols > 1` grid). Reads `fields` from `source` (or bound `drawer` row), or renders explicit `items`. Empty values (`""`, `null`, `undefined`) render a muted `—` by default; pass `omitEmpty: true` to drop empty fields instead.
  ```ts
  { type: "kv", cols: 2, fields: [{ label: "ID", field: "id", mono: true }, { label: "Status", field: "status", render: "badge", toneMap: { ok: "ok" } }] }
  { type: "kv", omitEmpty: true, items: [{ label: "Region", value: { $data: "get_state.region" }, mono: true }] }
  ```
- **`progress`** — Progress bar (`value: number | RefSpec`, `max?`, `tone?`, `label?`).
- **`badges`** — Row of badges and optional pulsing dots: `{ type: "badges", items: [{ label: "Live", tone: "ok", dot: true }], dots: [{ tone: "ok", pulse: true, label: "Live" }] }`.
- **`code`** — Monospace code block (`title?`, `value: string | RefSpec`; non-strings auto-format with `JSON.stringify(..., null, 2)`).
- **`empty`** — Empty state (`title`, `description?`, `icon?`, `action?`).
- **`skeleton`** — Placeholder shimmer lines (`lines?`, `width?`).

### Controls & Forms

- **`toolbar`** — Horizontal control bar (`between?`, `controls` array of `input`, `select`, or `button`). Inputs and selects automatically bind `set: true` to `param` (URL-synced in web mode).
  ```ts
  {
    type: "toolbar",
    between: true,
    controls: [
      { type: "input", param: "q", placeholder: "Search...", debounce: 150 },
      { type: "select", param: "env", options: [{ value: "all", label: "All envs" }, "prod", "staging"] },
      { type: "button", action: { label: "New", icon: "plus", opens: "new-dialog" } },
    ],
  }
  ```
- **`form`** — Standalone inline form calling an MCP `tool` on submit (`id?`, `tool`, `args?`, `keepValues?`, `submitLabel?`, `fields`).
  Field `kind`: `"text"` (default), `"textarea"` (`rows?`), `"select"` (`options`), `"checkbox"`, `"switch"`.

### Overlays & Disclosure

- **`dialog`** — Modal form popover opened by `ActionSpec.opens` (`id`, `title`, `description?`, `tool`, `args?`, `submitLabel?`, `fields`). Auto-closes and resets on success.
- **`drawer`** — Slide-over inspector panel bound to a row matching `bind: { source, key, equals }` (`id`, `title`, `description?`, `bind`, `body`, `actions?`). Inside `body` and `actions`, `{ $row: ... }` and `kv` resolve against the matched item.
- **`menu`** — Dropdown popover (`id`, `items` array of `"-"` dividers or `{ label, icon?, kbd?, danger?, href?, tool?, args?, set?, close?, confirm? }`). Trigger with `opens: id`.
- **`tabs`** — Client-local tabs (`id`, `card?`, `tabs: [{ label, body }]`). Runtime supports unlimited tabs (CSS-only previews support up to 6).
- **`details`** — Native collapsible `<details>` (`id?`, `summary`, `open?`, `body`). Open state survives live morphs when `id` is set.

### Layout & Inline

- **`card`** — Bordered section (`title?`, `description?`, `flush?`, `actions?`, `body`). Multi-child non-flush cards automatically stack with `14px` vertical spacing.
- **`stack`** — Vertical stack (`gap?`, `body`).
- **`row`** — Horizontal row (`gap?`, `between?`, `body`).
- **`grid`** — Responsive auto-fit grid (`min?`, `gap?`, `body`).
- **`separator`** — Horizontal rule `{ type: "separator" }`.
- **`text`** — Inline/paragraph text (`value: string | RefSpec`, `style?: "body" | "muted" | "mono" | "kbd"`).
- **`icon`** — Sprite icon (`name: IconName`, `label?`).

---

## Validation & Escape Hatch

- `defineSpecUi` runs `ViewSpecSchema.parse(spec)` immediately when defined — invalid node types, missing table `id`/`rowKey`, or malformed refs fail fast before the server starts.
- If a screen needs custom HTML markup outside the catalog, use `defineUi({ name, reads, view: async ({ call, params }) => html\`...\` })` with components from `dist/ui/components.d.ts`.
