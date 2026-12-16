# Recipes

Patterns for `mcp-projector` 0.5+, preferring declarative `defineSpecUi` (see [spec reference](spec.md)) and dropping down to `defineUi` only when bespoke HTML is needed. Adapt tool and field names to the server you're working on. Imports come from `"mcp-projector"`.

Common server shape assumed by the snippets (the UI only calls existing tools — never import the server's store or edit tools for the UI):

```ts
// Read tools (annotated readOnlyHint: true, or listed in reads):
//   list_tasks() -> structuredContent { tasks: { id, title, owner, status }[] }
// Write tools: add_task, set_status, delete_task
```

## Contents

1. [Dashboard with stats, search, table, confirm delete, and create dialog](#1-dashboard-with-stats-search-table-confirm-delete-and-create-dialog)
2. [Filters and tabs](#2-filters-and-tabs)
3. [Pagination](#3-pagination)
4. [Inspector drawer with Kv and Code](#4-inspector-drawer-with-kv-and-code)
5. [Run monitor with Progress and row Menu](#5-run-monitor-with-progress-and-row-menu)
6. [Settings form with switches and selects](#6-settings-form-with-switches-and-selects)
7. [Text-only read tools (`parse`)](#7-text-only-read-tools-parse)
8. [Approval queue and tool errors](#8-approval-queue-and-tool-errors)
9. [Custom HTML escape hatch (`defineUi`)](#9-custom-html-escape-hatch-defineui)
10. [Custom CSS and themes](#10-custom-css-and-themes)
11. [Web mode deployments](#11-web-mode-deployments)

---

## 1. Dashboard with stats, search, table, confirm delete, and create dialog

A complete, idiomatic `defineSpecUi` screen — zero HTML templates, URL-synced search, built-in `confirm` dialog on destructive actions, and modal `dialog` form:

```ts
import { defineSpecUi } from "mcp-projector";

export const ui = defineSpecUi(
  {
    name: "tasks",
    title: "Tasks",
    description: "Shared with your assistant",
    live: true,
    reads: ["list_tasks"],
    actions: [{ label: "New task", icon: "plus", opens: "new-task" }],
    body: [
      {
        type: "stats",
        min: 140,
        items: [
          { label: "To do", value: { $count: "list_tasks.tasks", where: { status: "todo" } } },
          { label: "Doing", value: { $count: "list_tasks.tasks", where: { status: "doing" } }, tone: "info" },
          { label: "Done", value: { $count: "list_tasks.tasks", where: { status: "done" } }, tone: "ok" },
        ],
      },
      {
        type: "toolbar",
        controls: [{ type: "input", param: "q", placeholder: "Search tasks...", debounce: 200 }],
      },
      {
        type: "card",
        title: "All tasks",
        flush: true,
        body: [
          {
            type: "table",
            id: "tasks",
            source: "list_tasks.tasks",
            rowKey: "id",
            search: { param: "q", fields: ["title", "owner"] },
            columns: [
              { label: "#", field: "id", render: "mono", width: "48px" },
              { label: "Task", field: "title", render: "bold" },
              { label: "Owner", field: "owner" },
              {
                label: "Status",
                field: "status",
                render: "badge",
                dot: true,
                width: "110px",
                toneMap: { todo: "neutral", doing: "info", done: "ok" },
              },
            ],
            rowActions: [
              {
                label: "Done",
                variant: "ghost",
                size: "sm",
                tool: "set_status",
                args: { id: { $row: "id" }, status: "done" },
              },
              {
                icon: "trash",
                ariaLabel: "Delete task",
                variant: "ghost",
                size: "sm",
                tool: "delete_task",
                args: { id: { $row: "id" } },
                confirm: "Delete this task for you and your assistant?",
              },
            ],
            empty: { title: "No tasks yet", description: "Ask your assistant to add one." },
          },
        ],
      },
      {
        type: "dialog",
        id: "new-task",
        title: "New task",
        description: "Your assistant sees it straight away.",
        tool: "add_task",
        args: { owner: "you" },
        submitLabel: "Create",
        fields: [{ name: "title", label: "Title", required: true }],
      },
    ],
  },
  { attachTo: ["list_tasks"] },
);
```

---

## 2. Filters and tabs

Use `tabs` for fixed subsets (each table gets its own `id` so row ids never collide), or `toolbar` + `where` for URL-synced filters:

```ts
// Toolbar filter (value "all" is automatically ignored by `where`)
{
  type: "toolbar",
  controls: [
    { type: "input", param: "q", placeholder: "Search...", debounce: 150 },
    { type: "select", param: "status", options: [{ value: "all", label: "All" }, "todo", "doing", "done"] },
  ],
},
{
  type: "table",
  id: "filtered-tasks",
  source: "list_tasks.tasks",
  rowKey: "id",
  where: { status: { $param: "status" } },
  search: { param: "q", fields: ["title"] },
  columns: [{ label: "Title", field: "title" }],
}
```

```ts
// Tabs (wrapped in a Card with `card: true`)
{
  type: "tabs",
  id: "task-tabs",
  card: true,
  tabs: [
    { label: "All", body: [{ type: "table", id: "tasks-all", source: "list_tasks.tasks", rowKey: "id", columns }] },
    { label: "Doing", body: [{ type: "table", id: "tasks-doing", source: "list_tasks.tasks", rowKey: "id", where: { status: "doing" }, columns }] },
  ],
}
```

---

## 3. Pagination

Add `pageSize` (and optional `pageParam`, defaulting to `"page"`) directly on any `table` node. Projector slices the rows, clamps untrusted params, and renders `Pagination` automatically when there are multiple pages:

```ts
{
  type: "table",
  id: "history",
  source: "list_history.items",
  rowKey: "id",
  pageSize: 20,
  pageParam: "page",
  columns: [
    { label: "#", field: "id", render: "mono", width: "48px" },
    { label: "Request", field: "title" },
    { label: "Outcome", field: "state", render: "badge", toneMap: { approved: "ok", rejected: "bad" } },
  ],
}
```

---

## 4. Inspector drawer with Kv and Code

Bind a `drawer` to a row selected via a URL-synced param (`set: { selected: { $row: "id" } }, opens: "task-drawer"`). Inside the drawer, `kv`, `code`, `details`, and `actions` automatically read from the matched row (empty `kv` fields show a muted `—`, or pass `omitEmpty: true` to hide them):

```ts
// In table.rowActions:
{ label: "Inspect", variant: "ghost", size: "sm", set: { selected: { $row: "id" } }, opens: "task-drawer" }

// Drawer node in spec.body:
{
  type: "drawer",
  id: "task-drawer",
  title: "Task Inspector",
  bind: { source: "list_tasks.tasks", key: "id", equals: { $param: "selected" } },
  body: [
    {
      type: "kv",
      cols: 2,
      fields: [
        { label: "ID", field: "id", mono: true },
        { label: "Owner", field: "owner" },
        { label: "Status", field: "status", render: "badge", toneMap: { todo: "neutral", doing: "info", done: "ok" } },
      ],
    },
    {
      type: "details",
      id: "raw-task",
      summary: "Raw JSON",
      body: [{ type: "code", title: "task.json", value: { $row: "." } }],
    },
  ],
  actions: [
    { label: "Delete", variant: "danger", tool: "delete_task", args: { id: { $row: "id" } }, close: true, confirm: "Delete task?" },
  ],
}
```

---

## 5. Run monitor with Progress and row Menu

`table` renders progress bars natively (`render: "progress"`), and top-level or card actions can open a `menu` popover:

```ts
{
  type: "table",
  id: "runs",
  source: "list_runs.runs",
  rowKey: "id",
  columns: [
    { label: "Run", field: "id", render: "mono", width: "90px" },
    { label: "Name", field: "name", render: "bold" },
    { label: "State", field: "state", render: "badge", dot: true, toneMap: { running: "info", done: "ok", failed: "bad" } },
    { label: "Progress", field: "progress", render: "progress", width: "140px" },
  ],
  rowActions: [
    { label: "Cancel", variant: "ghost", size: "sm", tool: "cancel_run", args: { id: { $row: "id" } }, confirm: "Cancel this run?" },
  ],
}
```

---

## 6. Settings form with switches and selects

Use a `form` node with `keepValues: true` so the form doesn't clear after saving:

```ts
{
  type: "card",
  title: "Settings",
  body: [
    {
      type: "form",
      tool: "save_settings",
      keepValues: true,
      submitLabel: "Save settings",
      fields: [
        { name: "region", label: "Region", kind: "select", value: { $data: "get_settings.region" }, options: ["us-east-1", "eu-west-1", "ap-southeast-2"] },
        { name: "autoApprove", label: "Auto-approve small requests", kind: "switch", value: { $data: "get_settings.autoApprove" } },
      ],
    },
  ],
}
```

---

## 7. Text-only read tools (`parse`)

If a server's read tool returns plain text instead of `structuredContent`, pass `parse` in the second argument to `defineSpecUi` without changing the server's tool:

```ts
export const ui = defineSpecUi(
  {
    name: "notes",
    title: "Notes",
    reads: ["list_notes"],
    body: [{ type: "table", id: "notes", source: "list_notes.notes", rowKey: "id", columns: [{ label: "Title", field: "title" }] }],
  },
  {
    parse: {
      list_notes: (r) => ({
        notes: String(r.content?.[0]?.text ?? "")
          .split("\n")
          .flatMap((line) => {
            const m = /^#(\d+) (.*)$/.exec(line);
            return m ? [{ id: Number(m[1]), title: m[2] }] : [];
          }),
      }),
    },
  },
);
```

---

## 8. Approval queue and tool errors

When a tool throws, returns `{ isError: true }`, or fails Zod validation, Projector displays its error text via `p-error` on the control that triggered it and restores the control's last server-rendered state:

```ts
{
  type: "table",
  id: "queue",
  source: "list_approvals.approvals",
  rowKey: "id",
  where: { state: "pending" },
  columns: [
    { label: "Request", field: "title", render: "bold" },
    { label: "By", field: "requestedBy" },
  ],
  rowActions: [
    { label: "Reject", variant: "secondary", size: "sm", tool: "decide", args: { id: { $row: "id" }, decision: "reject" } },
    { label: "Approve", size: "sm", tool: "decide", args: { id: { $row: "id" }, decision: "approve" } },
  ],
  actionsWidth: "160px",
  empty: { title: "Nothing to approve", description: "Requests from your assistant show up here." },
}
```

---

## 9. Custom HTML escape hatch (`defineUi`)

When a screen needs bespoke markup (like a custom activity feed, per-item inline selects, or `try`/`catch` fallback cards around flaky tools), drop down to `defineUi`:

```ts
import { defineUi, html, Card, Muted, Mono, Stat, type ReadTool } from "mcp-projector";

const Usage = async (call: ReadTool) => {
  try {
    const r = await call("get_usage");
    if (r.isError) return Muted(r.content?.[0]?.text ?? "Usage unavailable.");
    return Stat({ label: "This month", value: r.structuredContent?.total ?? "?" });
  } catch {
    return Muted("Usage unavailable.");
  }
};

export const ui = defineUi({
  name: "ops",
  reads: ["get_usage", "list_events"],
  view: async ({ user, call }) => {
    const events: { id: string; at: number; text: string }[] = (await call("list_events")).structuredContent?.events ?? [];
    return html`<div class="stack" style="max-width:880px;margin:0 auto">
      ${await Usage(call)}
      ${Card({ title: `Activity (${user})` },
        html`<ul class="stack" style="--gap:6px;list-style:none;margin:0;padding:0">${events.map((e) =>
          html`<li id="ev-${e.id}" class="row sm">${Mono(new Date(e.at).toISOString().slice(11, 19))} ${e.text}</li>`)}</ul>`)}
    </div>`;
  },
});
```

---

## 10. Custom CSS and themes

Use `--p-*` tokens so light and dark mode keep working. `css` is unlayered and wins over the built-in kit:

```ts
import { defineSpecUi, themes } from "mcp-projector";

defineSpecUi(spec, { css: themes.terminal }); // or themes.pop
defineSpecUi(spec, { css: `${themes.terminal}:root { --p-ok: #7bd88f; }` });
```

---

## 11. Web mode deployments

A local stdio server needs no `web` config: without `origin`, Projector serves the UI on `127.0.0.1` itself. Hosted servers pass `web: { origin, secret, mcp }` (plus `claim` backed by shared storage on multi-instance or serverless hosts; see `docs/web-mode.md`):

**Streamable HTTP server on the same listener:**

```ts
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
const mcp = toNodeHandler(createMcpHandler(createServer));
http.createServer((req, res) => (req.url?.startsWith("/mcp") ? mcp(req, res) : ui.site!.node(req, res))).listen(3000);
```

**Express** (mount at app root before body parsers):

```ts
app.use((req, res, next) => ui.site!.node(req, res, next));
app.use(express.json());
```

**Fetch runtimes (Workers, Bun, Deno, Hono):**

```ts
const response = await ui.site!.fetch(request);
if (response) return response;
```
