// Visual Component Library & ViewSpec reference — built 100% with defineSpecUi.
import { defineSpecUi, type IconName, type NodeSpec, type ViewSpec } from "mcp-projector";
import { handleMcp } from "./server.js";

const ICONS: IconName[] = [
  "plus",
  "check",
  "x",
  "more",
  "chevron",
  "down",
  "search",
  "trash",
  "pin",
  "external",
  "refresh",
  "sun",
  "moon",
  "monitor",
];

type PropRow = { prop: string; type: string; required: string; description: string };

/** Uniform showcase block for each component: Live Preview -> JSON Spec Snippet -> Props Table. */
const docSection = (
  id: string,
  title: string,
  description: string,
  preview: NodeSpec[],
  snippet: string,
  props: PropRow[],
): NodeSpec => ({
  type: "stack",
  gap: 14,
  body: [
    { type: "card", title: `${title} — Live Preview`, description, body: preview },
    {
      type: "grid",
      min: 360,
      gap: 14,
      body: [
        { type: "code", title: `${id}.spec.json`, value: snippet },
        {
          type: "card",
          title: "Props",
          flush: true,
          body: [
            {
              type: "table",
              id: `props-${id}`,
              rowKey: "prop",
              rows: props,
              columns: [
                { label: "Prop", field: "prop", render: "mono", width: "120px" },
                { label: "Type", field: "type", render: "mono", width: "160px" },
                {
                  label: "Req",
                  field: "required",
                  render: "badge",
                  width: "76px",
                  toneMap: { yes: "info" },
                  outline: true,
                },
                { label: "Description", field: "description" },
              ],
            },
          ],
        },
      ],
    },
  ],
});

const spec: ViewSpec = {
  name: "gallery",
  title: "Projector Component Library",
  description:
    "Visual ViewSpec reference — live preview, JSON spec snippet, and props for every node · powered by defineSpecUi",
  live: true,
  maxWidth: 1040,
  reads: ["get_state"],
  actions: [
    { label: "Menu", icon: "more", variant: "secondary", opens: "gallery-menu" },
    { label: "Drawer", variant: "secondary", opens: "inspector-drawer" },
    { label: "Dialog", icon: "plus", opens: "new-item-dialog" },
  ],
  body: [
    {
      type: "menu",
      id: "gallery-menu",
      items: [
        { label: "Advance progress +10%", icon: "refresh", kbd: "+10", tool: "bump_progress", args: { delta: 10 } },
        { label: "Reset progress", icon: "x", tool: "bump_progress", args: { reset: true } },
        "-",
        {
          label: "Clear completed items",
          icon: "trash",
          danger: true,
          confirm: "Remove all completed (100%) items?",
          tool: "clear_done",
        },
      ],
    },
    {
      type: "tabs",
      id: "spec-library",
      card: true,
      tabs: [
        {
          label: "Table & Pagination",
          body: [
            docSection(
              "table",
              "table + toolbar",
              "Keyed data table with URL-synced search, env filter, pagination, badges, progress bars, and row actions with confirm.",
              [
                {
                  type: "toolbar",
                  between: true,
                  controls: [
                    { type: "input", param: "q", placeholder: "Search items (URL-synced)...", debounce: 150 },
                    {
                      type: "select",
                      param: "env",
                      options: [
                        { value: "all", label: "All envs" },
                        { value: "prod", label: "prod" },
                        { value: "staging", label: "staging" },
                        { value: "dev", label: "dev" },
                      ],
                    },
                    {
                      type: "button",
                      action: { label: "Add item", icon: "plus", size: "sm", opens: "new-item-dialog" },
                    },
                  ],
                },
                {
                  type: "table",
                  id: "items-tbl",
                  source: "get_state.items",
                  rowKey: "id",
                  where: { env: { $param: "env" } },
                  search: { param: "q", fields: ["name"] },
                  pageSize: 4,
                  pageParam: "page",
                  empty: {
                    title: "No matching items",
                    description: "Reset filters or create a new item.",
                    action: { label: "Reset", variant: "secondary", size: "sm", set: { q: "", env: "all", page: 1 } },
                  },
                  columns: [
                    { label: "#", field: "id", render: "mono", width: "48px" },
                    { label: "Item", field: "name", render: "bold" },
                    { label: "Env", field: "env", render: "badge", outline: true, width: "90px" },
                    {
                      label: "Status",
                      field: "status",
                      render: "badge",
                      dot: true,
                      toneMap: { ok: "ok", warn: "warn", bad: "bad", info: "info" },
                      width: "96px",
                    },
                    {
                      label: "Progress",
                      field: "progress",
                      render: "progress",
                      width: "130px",
                    },
                  ],
                  rowActions: [
                    {
                      label: "Inspect",
                      variant: "ghost",
                      size: "sm",
                      set: { item: { $row: "id" } },
                      opens: "inspector-drawer",
                    },
                    {
                      icon: "trash",
                      ariaLabel: "Delete item",
                      variant: "ghost",
                      size: "sm",
                      tool: "delete_item",
                      args: { id: { $row: "id" } },
                      confirm: "Delete this item?",
                    },
                  ],
                  actionsWidth: "130px",
                },
              ],
              JSON.stringify(
                {
                  type: "table",
                  id: "items-tbl",
                  source: "get_state.items",
                  rowKey: "id",
                  where: { env: { $param: "env" } },
                  search: { param: "q", fields: ["name"] },
                  pageSize: 4,
                  columns: [
                    { label: "#", field: "id", render: "mono" },
                    { label: "Status", field: "status", render: "badge", dot: true },
                    { label: "Progress", field: "progress", render: "progress" },
                  ],
                  rowActions: [
                    { label: "Inspect", set: { item: { $row: "id" } }, opens: "inspector-drawer" },
                    { icon: "trash", tool: "delete_item", args: { id: { $row: "id" } }, confirm: "Delete?" },
                  ],
                },
                null,
                2,
              ),
              [
                { prop: "id", type: "string", required: "yes", description: "Stable DOM id for in-place morphing." },
                { prop: "rowKey", type: "string", required: "yes", description: "Unique key field on each row." },
                {
                  prop: "source | rows",
                  type: "string | object[]",
                  required: "yes",
                  description: "Dot-path to read-tool array, or static rows.",
                },
                {
                  prop: "where",
                  type: "Record<string, any>",
                  required: "no",
                  description: "Exact-match filters (supports $param).",
                },
                {
                  prop: "search",
                  type: "{ param, fields }",
                  required: "no",
                  description: "Case-insensitive substring search.",
                },
                {
                  prop: "pageSize",
                  type: "number",
                  required: "no",
                  description: "Adds automatic Pagination controls.",
                },
                {
                  prop: "columns",
                  type: "TableColumn[]",
                  required: "yes",
                  description: "Supports text, bold, mono, badge, progress.",
                },
                {
                  prop: "rowActions",
                  type: "ActionSpec[]",
                  required: "no",
                  description: "Per-row buttons with $row refs & confirm.",
                },
              ],
            ),
          ],
        },
        {
          label: "Kv",
          body: [
            docSection(
              "kv",
              "kv",
              "Key-value inspector list — hairline rows by default, or a multi-column grid with `cols`.",
              [
                {
                  type: "grid",
                  min: 320,
                  gap: 16,
                  body: [
                    {
                      type: "card",
                      title: "Single column (default)",
                      body: [
                        {
                          type: "kv",
                          source: "get_state.settings",
                          fields: [
                            { label: "Project", field: "project", mono: true },
                            { label: "Region", field: "region", render: "badge", toneMap: { "us-east-1": "info" } },
                            {
                              label: "Auto-sync",
                              field: "autoSync",
                              render: "badge",
                              toneMap: { true: "ok" },
                              labelMap: { true: "Enabled", false: "Off" },
                            },
                          ],
                        },
                      ],
                    },
                    {
                      type: "card",
                      title: "Multi-column (cols: 2)",
                      body: [
                        {
                          type: "kv",
                          cols: 2,
                          items: [
                            { label: "Runtime", value: "Zero-dep morph", mono: true },
                            { label: "Transport", value: "MCP tools/call", mono: true },
                            { label: "Progress", value: { $data: "get_state.progress" }, mono: true },
                            { label: "Items", value: { $count: "get_state.items" }, mono: true },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
              JSON.stringify(
                {
                  type: "kv",
                  cols: 2,
                  source: "get_state.settings",
                  fields: [
                    { label: "Project", field: "project", mono: true },
                    { label: "Region", field: "region", render: "badge" },
                  ],
                },
                null,
                2,
              ),
              [
                {
                  prop: "cols",
                  type: "number",
                  required: "no",
                  description: "1 = hairline list (default); >1 = multi-column grid.",
                },
                {
                  prop: "omitEmpty",
                  type: "boolean",
                  required: "no",
                  description: "Omit fields with empty values (default shows —).",
                },
                {
                  prop: "source",
                  type: "string",
                  required: "no",
                  description: "Dot-path to object (defaults to bound Drawer row).",
                },
                {
                  prop: "fields",
                  type: "(string | KvField)[]",
                  required: "no",
                  description: "Fields read from source or bound row.",
                },
                {
                  prop: "items",
                  type: "KvItem[]",
                  required: "no",
                  description: "Explicit label/value/mono pairs (supports Ref).",
                },
              ],
            ),
          ],
        },
        {
          label: "Stats",
          body: [
            docSection(
              "stats",
              "stats",
              "Responsive metric cards computed declaratively with `$count` and optional `where` filters.",
              [
                {
                  type: "stats",
                  min: 160,
                  items: [
                    { label: "Total Items", value: { $count: "get_state.items" }, delta: "Live state" },
                    {
                      label: "Healthy",
                      value: { $count: "get_state.items", where: { status: "ok" } },
                      delta: "All green",
                      tone: "ok",
                    },
                    {
                      label: "Warnings",
                      value: { $count: "get_state.items", where: { status: "warn" } },
                      delta: "Check soon",
                      tone: "warn",
                    },
                    {
                      label: "Errors",
                      value: { $count: "get_state.items", where: { status: "bad" } },
                      delta: "Needs retry",
                      tone: "bad",
                    },
                  ],
                },
              ],
              JSON.stringify(
                {
                  type: "stats",
                  min: 160,
                  items: [
                    { label: "Total", value: { $count: "get_state.items" } },
                    { label: "Failed", value: { $count: "get_state.items", where: { status: "bad" } }, tone: "bad" },
                  ],
                },
                null,
                2,
              ),
              [
                { prop: "min", type: "number", required: "no", description: "Minimum card width in px (default 160)." },
                { prop: "items[].label", type: "string", required: "yes", description: "Metric label." },
                {
                  prop: "items[].value",
                  type: "string | number | Ref",
                  required: "yes",
                  description: "Literal or $count / $data ref.",
                },
                {
                  prop: "items[].delta",
                  type: "string",
                  required: "no",
                  description: "Small caption below the number.",
                },
                {
                  prop: "items[].tone",
                  type: "Tone",
                  required: "no",
                  description: "neutral | ok | warn | bad | info.",
                },
              ],
            ),
          ],
        },
        {
          label: "Form & Controls",
          body: [
            docSection(
              "form",
              "form + buttons",
              "Inline form submitting directly to an MCP tool (`save_settings`) with inputs, selects, textareas, checkboxes, and switches.",
              [
                {
                  type: "grid",
                  min: 320,
                  gap: 16,
                  body: [
                    {
                      type: "form",
                      tool: "save_settings",
                      keepValues: true,
                      submitLabel: "Save settings",
                      fields: [
                        {
                          name: "project",
                          label: "Project",
                          value: { $data: "get_state.settings.project" },
                          required: true,
                        },
                        {
                          name: "region",
                          label: "Region",
                          kind: "select",
                          value: { $data: "get_state.settings.region" },
                          options: ["us-east-1", "eu-west-1", "ap-southeast-2"],
                        },
                        {
                          name: "notes",
                          label: "Notes",
                          kind: "textarea",
                          rows: 3,
                          value: { $data: "get_state.settings.notes" },
                        },
                        {
                          name: "autoSync",
                          label: "Auto-sync",
                          kind: "switch",
                          value: { $data: "get_state.settings.autoSync" },
                        },
                        {
                          name: "strictMode",
                          label: "Strict mode",
                          kind: "checkbox",
                          value: { $data: "get_state.settings.strictMode" },
                        },
                      ],
                    },
                    {
                      type: "stack",
                      gap: 12,
                      body: [
                        { type: "text", value: "Button variants & built-in confirm dialog:", style: "muted" },
                        {
                          type: "toolbar",
                          controls: [
                            {
                              type: "button",
                              action: { label: "Primary", tool: "bump_progress", args: { delta: 10 } },
                            },
                            {
                              type: "button",
                              action: {
                                label: "Secondary",
                                variant: "secondary",
                                tool: "bump_progress",
                                args: { delta: 5 },
                              },
                            },
                            {
                              type: "button",
                              action: { label: "Ghost", variant: "ghost", tool: "bump_progress", args: { delta: 1 } },
                            },
                            {
                              type: "button",
                              action: {
                                label: "Danger + Confirm",
                                variant: "danger",
                                tool: "bump_progress",
                                args: { reset: true },
                                confirm: "Reset shared progress to 0%?",
                              },
                            },
                            { type: "button", action: { label: "Disabled", disabled: true } },
                          ],
                        },
                        { type: "separator" },
                        {
                          type: "row",
                          body: [
                            { type: "text", value: "Inline text styles:", style: "muted" },
                            { type: "text", value: "monospace-id", style: "mono" },
                            { type: "text", value: "⌘K", style: "kbd" },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
              JSON.stringify(
                {
                  type: "form",
                  tool: "save_settings",
                  keepValues: true,
                  submitLabel: "Save settings",
                  fields: [
                    {
                      name: "project",
                      label: "Project",
                      value: { $data: "get_state.settings.project" },
                      required: true,
                    },
                    { name: "region", label: "Region", kind: "select", options: ["us-east-1", "eu-west-1"] },
                    {
                      name: "autoSync",
                      label: "Auto-sync",
                      kind: "switch",
                      value: { $data: "get_state.settings.autoSync" },
                    },
                  ],
                },
                null,
                2,
              ),
              [
                { prop: "tool", type: "string", required: "yes", description: "MCP tool called on form submit." },
                {
                  prop: "args",
                  type: "Record<string, any>",
                  required: "no",
                  description: "Extra typed args merged with fields.",
                },
                {
                  prop: "keepValues",
                  type: "boolean",
                  required: "no",
                  description: "Prevent form reset after success.",
                },
                {
                  prop: "fields[].kind",
                  type: "text | textarea | select | checkbox | switch",
                  required: "no",
                  description: "Control type (default text).",
                },
              ],
            ),
          ],
        },
        {
          label: "Details & Code",
          body: [
            docSection(
              "details-code",
              "details + code",
              "Native collapsible `<details>` (open state survives live morphs) paired with monospace `code` blocks.",
              [
                {
                  type: "details",
                  id: "det-live",
                  summary: "Live settings JSON (open state survives morphs)",
                  open: true,
                  body: [{ type: "code", title: "settings.json", value: { $data: "get_state.settings" } }],
                },
                {
                  type: "details",
                  id: "det-closed",
                  summary: "Collapsed by default",
                  body: [{ type: "text", value: "Expanded content rendered cleanly inside Details." }],
                },
              ],
              JSON.stringify(
                {
                  type: "details",
                  id: "det-live",
                  summary: "Live settings JSON",
                  open: true,
                  body: [{ type: "code", title: "settings.json", value: { $data: "get_state.settings" } }],
                },
                null,
                2,
              ),
              [
                { prop: "id", type: "string", required: "no", description: "Preserves open/closed state on morph." },
                { prop: "summary", type: "string", required: "yes", description: "Clickable summary header." },
                { prop: "open", type: "boolean", required: "no", description: "Initial expanded state." },
                { prop: "code.title", type: "string", required: "no", description: "Optional filename/header bar." },
                {
                  prop: "code.value",
                  type: "string | Ref",
                  required: "yes",
                  description: "String or object (auto JSON formatted).",
                },
              ],
            ),
          ],
        },
        {
          label: "Drawer, Dialog & Menu",
          body: [
            docSection(
              "overlays",
              "drawer + dialog + menu",
              "Native popover overlays — zero client framework, triggered by `opens` on any button.",
              [
                {
                  type: "toolbar",
                  controls: [
                    {
                      type: "button",
                      action: { label: "Open Drawer (Inspector)", variant: "secondary", opens: "inspector-drawer" },
                    },
                    { type: "button", action: { label: "Open Dialog (Form)", opens: "new-item-dialog" } },
                    {
                      type: "button",
                      action: { label: "Open Menu", variant: "secondary", icon: "more", opens: "gallery-menu" },
                    },
                  ],
                },
              ],
              JSON.stringify(
                {
                  type: "drawer",
                  id: "inspector-drawer",
                  title: "Item Inspector",
                  bind: { source: "get_state.items", key: "id", equals: { $param: "item" } },
                  body: [
                    { type: "kv", cols: 2, fields: ["id", "env", "status", "progress"] },
                    { type: "code", title: "item.json", value: { $row: "." } },
                  ],
                },
                null,
                2,
              ),
              [
                { prop: "id", type: "string", required: "yes", description: "Target id matched by Button `opens`." },
                {
                  prop: "drawer.bind",
                  type: "{ source, key, equals }",
                  required: "yes",
                  description: "Binds matching row for child kv/code/actions.",
                },
                {
                  prop: "dialog.tool",
                  type: "string",
                  required: "yes",
                  description: "MCP tool called when dialog form submits.",
                },
                {
                  prop: "menu.items",
                  type: "(MenuItem | '-')[]",
                  required: "yes",
                  description: "Buttons, external links, or '-' dividers.",
                },
              ],
            ),
          ],
        },
        {
          label: "Progress, Badges & States",
          body: [
            docSection(
              "status",
              "progress + badges + empty + skeleton",
              "Status indicators, animated progress bars, empty states, and loading skeletons.",
              [
                {
                  type: "card",
                  title: "Interactive Progress",
                  actions: [
                    { label: "+10%", size: "sm", variant: "secondary", tool: "bump_progress", args: { delta: 10 } },
                    { label: "Reset", size: "sm", variant: "ghost", tool: "bump_progress", args: { reset: true } },
                  ],
                  body: [
                    {
                      type: "stack",
                      gap: 10,
                      body: [
                        {
                          type: "progress",
                          value: { $data: "get_state.progress" },
                          tone: "info",
                          label: "Live progress",
                        },
                        { type: "progress", value: 85, tone: "ok" },
                        { type: "progress", value: 50, tone: "warn" },
                        { type: "progress", value: 20, tone: "bad" },
                      ],
                    },
                  ],
                },
                {
                  type: "badges",
                  items: [
                    { label: "neutral" },
                    { label: "ok", tone: "ok", dot: true },
                    { label: "warn", tone: "warn", dot: true },
                    { label: "bad", tone: "bad", dot: true },
                    { label: "info outline", tone: "info", outline: true },
                  ],
                  dots: [
                    { tone: "ok", pulse: true, label: "live" },
                    { tone: "warn", label: "warn" },
                    { tone: "bad", label: "bad" },
                  ],
                },
                {
                  type: "grid",
                  min: 280,
                  gap: 14,
                  body: [
                    {
                      type: "empty",
                      icon: "search",
                      title: "Empty state",
                      description: "Shown when a collection has no rows.",
                      action: { label: "Add item", size: "sm", variant: "secondary", opens: "new-item-dialog" },
                    },
                    { type: "card", title: "Skeleton", body: [{ type: "skeleton", lines: 3 }] },
                  ],
                },
              ],
              JSON.stringify(
                [
                  { type: "progress", value: { $data: "get_state.progress" }, tone: "info" },
                  { type: "badges", items: [{ label: "ok", tone: "ok", dot: true }] },
                  { type: "empty", icon: "search", title: "Nothing here" },
                  { type: "skeleton", lines: 3 },
                ],
                null,
                2,
              ),
              [
                {
                  prop: "progress.value",
                  type: "number | Ref",
                  required: "yes",
                  description: "0..max progress value.",
                },
                {
                  prop: "badges.items",
                  type: "BadgeSpec[]",
                  required: "yes",
                  description: "Tone, dot, and outline badges.",
                },
                {
                  prop: "empty.title",
                  type: "string",
                  required: "yes",
                  description: "Heading + optional description & action.",
                },
                {
                  prop: "skeleton.lines",
                  type: "number",
                  required: "no",
                  description: "Placeholder line count (default 3).",
                },
              ],
            ),
          ],
        },
        {
          label: "Icons (Sprite)",
          body: [
            docSection(
              "icons",
              "icon (shared SVG sprite)",
              "All 14 built-in icons rendered via `<use href='#p-i-...'>` against the single page-shell sprite.",
              [
                {
                  type: "grid",
                  min: 130,
                  gap: 10,
                  body: ICONS.map((name) => ({
                    type: "card",
                    body: [{ type: "icon", name, label: name }],
                  })),
                },
              ],
              JSON.stringify({ type: "icon", name: "refresh", label: "refresh" }, null, 2),
              [
                {
                  prop: "name",
                  type: "IconName",
                  required: "yes",
                  description: "One of the 14 built-in sprite icons.",
                },
                {
                  prop: "label",
                  type: "string",
                  required: "no",
                  description: "Optional monospace label next to the icon.",
                },
              ],
            ),
          ],
        },
      ],
    },
    {
      type: "drawer",
      id: "inspector-drawer",
      title: "Item Inspector",
      description: "Bound declaratively to `get_state.items` where `id === $param.item`.",
      bind: { source: "get_state.items", key: "id", equals: { $param: "item" } },
      body: [
        {
          type: "kv",
          cols: 2,
          fields: [
            { label: "ID", field: "id", mono: true },
            { label: "Env", field: "env", render: "badge" },
            {
              label: "Status",
              field: "status",
              render: "badge",
              toneMap: { ok: "ok", warn: "warn", bad: "bad", info: "info" },
            },
            { label: "Progress", field: "progress", mono: true },
          ],
        },
        { type: "progress", value: { $row: "progress" }, tone: "info" },
        { type: "code", title: "item.json", value: { $row: "." } },
      ],
      actions: [
        {
          label: "Delete item",
          variant: "danger",
          tool: "delete_item",
          args: { id: { $row: "id" } },
          close: true,
          confirm: "Delete this item?",
        },
      ],
    },
    {
      type: "dialog",
      id: "new-item-dialog",
      title: "New item",
      description: "Creates an item through the gallery MCP server.",
      tool: "add_item",
      submitLabel: "Create",
      fields: [
        { name: "name", label: "Name", required: true, placeholder: "Warm edge cache" },
        { name: "env", label: "Environment", kind: "select", value: "prod", options: ["prod", "staging", "dev"] },
        { name: "status", label: "Status", kind: "select", value: "info", options: ["info", "ok", "warn", "bad"] },
      ],
    },
  ],
};

export const ui = defineSpecUi(spec, {
  attachTo: ["get_state"],
  web: {
    origin: process.env.UI_ORIGIN,
    secret: process.env.UI_SECRET,
    mcp: (req) => handleMcp(req),
  },
});
