// Declarative, agent-first UI specification: validates a structured ViewSpec with Zod and compiles it
// deterministically onto Projector's HTML components and defineUi() runtime.
import { z } from "zod";
import { type Html, html } from "./html.js";
import {
  type Action,
  Badge,
  Button,
  Card,
  Checkbox,
  Close,
  Code,
  Details,
  Dialog,
  Dot,
  Drawer,
  Empty,
  Form,
  Grid,
  Header,
  Icon,
  type IconName,
  Input,
  Kbd,
  Kv,
  Menu,
  type MenuItem,
  Mono,
  Muted,
  Pagination,
  Progress,
  Row,
  Select,
  Separator,
  Skeleton,
  Stack,
  Stat,
  Table,
  Tabs,
  Textarea,
  ThemeToggle,
  type Tone,
} from "./ui/components.js";
import { defineUi, type Params, type Ui, type UiOptions } from "./ui.js";

const ToneSchema = z.enum(["neutral", "ok", "warn", "bad", "info"]);
const VariantSchema = z.enum(["primary", "secondary", "ghost", "danger"]);
const SizeSchema = z.enum(["sm", "md"]);
const IconSchema = z.enum([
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
]);

/** Dynamic reference resolved against view params, read-tool data, or the current table/drawer item. */
export const RefSchema = z.union([
  z.object({ $param: z.string() }),
  z.object({ $row: z.string() }),
  z.object({ $data: z.string() }),
  z.object({ $count: z.string(), where: z.record(z.string(), z.unknown()).optional() }),
]);
export type RefSpec = z.infer<typeof RefSchema>;

const ScalarOrRef = z.union([z.string(), z.number(), z.boolean(), z.null(), RefSchema]);

export const ActionSpecSchema = z.object({
  label: z.string().optional(),
  icon: IconSchema.optional(),
  ariaLabel: z.string().optional(),
  variant: VariantSchema.optional(),
  size: SizeSchema.optional(),
  disabled: z.boolean().optional(),
  tool: z.string().optional(),
  args: z.record(z.string(), ScalarOrRef).optional(),
  set: z.record(z.string(), ScalarOrRef).optional(),
  opens: z.string().optional(),
  close: z.boolean().optional(),
  confirm: z.string().optional(),
});
export type ActionSpec = z.infer<typeof ActionSpecSchema>;

const MenuItemSpecSchema = z.union([
  z.literal("-"),
  z.object({
    label: z.string(),
    icon: IconSchema.optional(),
    kbd: z.string().optional(),
    danger: z.boolean().optional(),
    href: z.string().optional(),
    tool: z.string().optional(),
    args: z.record(z.string(), ScalarOrRef).optional(),
    set: z.record(z.string(), ScalarOrRef).optional(),
    close: z.boolean().optional(),
    confirm: z.string().optional(),
  }),
]);

const OptionSchema = z.union([z.string(), z.object({ value: z.string(), label: z.string() })]);

const FormFieldSchema = z.object({
  name: z.string(),
  label: z.string(),
  kind: z.enum(["text", "textarea", "select", "checkbox", "switch"]).optional(),
  required: z.boolean().optional(),
  placeholder: z.string().optional(),
  hint: z.string().optional(),
  rows: z.number().int().positive().optional(),
  options: z.array(OptionSchema).optional(),
  value: ScalarOrRef.optional(),
});

const TableColumnSchema = z.object({
  label: z.string(),
  field: z.string(),
  render: z.enum(["text", "bold", "mono", "badge", "progress"]).optional(),
  width: z.string().optional(),
  align: z.enum(["left", "right"]).optional(),
  toneMap: z.record(z.string(), ToneSchema).optional(),
  labelMap: z.record(z.string(), z.string()).optional(),
  dot: z.boolean().optional(),
  outline: z.boolean().optional(),
});

const KvFieldSchema = z.union([
  z.string(),
  z.object({
    label: z.string(),
    field: z.string(),
    mono: z.boolean().optional(),
    render: z.enum(["text", "badge"]).optional(),
    toneMap: z.record(z.string(), ToneSchema).optional(),
    labelMap: z.record(z.string(), z.string()).optional(),
  }),
]);

const KvStaticItemSchema = z.object({
  label: z.string(),
  value: ScalarOrRef,
  mono: z.boolean().optional(),
});

export type NodeSpec =
  | { type: "stack"; gap?: number; body: NodeSpec[] }
  | { type: "row"; gap?: number; between?: boolean; body: NodeSpec[] }
  | { type: "grid"; min?: number; gap?: number; body: NodeSpec[] }
  | { type: "separator" }
  | { type: "text"; value: string | RefSpec; style?: "body" | "muted" | "mono" | "kbd" }
  | { type: "icon"; name: IconName; label?: string }
  | {
      type: "badges";
      items: { label: string; tone?: Tone; dot?: boolean; outline?: boolean }[];
      dots?: { tone?: Tone; pulse?: boolean; label?: string }[];
    }
  | {
      type: "stats";
      min?: number;
      items: { label: string; value: string | number | RefSpec; delta?: string; tone?: Tone }[];
    }
  | {
      type: "toolbar";
      between?: boolean;
      controls: (
        | { type: "input"; param: string; placeholder?: string; debounce?: number }
        | { type: "select"; param: string; options: (string | { value: string; label: string })[] }
        | { type: "button"; action: ActionSpec }
      )[];
    }
  | {
      type: "table";
      id: string;
      source?: string;
      rows?: Record<string, unknown>[];
      rowKey: string;
      where?: Record<string, unknown>;
      search?: { param: string; fields: string[] };
      pageSize?: number;
      pageParam?: string;
      empty?: { title: string; description?: string; icon?: IconName; action?: ActionSpec };
      columns: z.infer<typeof TableColumnSchema>[];
      rowActions?: ActionSpec[];
      actionsWidth?: string;
    }
  | {
      type: "tabs";
      id: string;
      card?: boolean;
      tabs: { label: string; body: NodeSpec[] }[];
    }
  | {
      type: "card";
      title?: string;
      description?: string;
      flush?: boolean;
      actions?: ActionSpec[];
      body: NodeSpec[];
    }
  | {
      type: "kv";
      cols?: number;
      omitEmpty?: boolean;
      source?: string;
      fields?: z.infer<typeof KvFieldSchema>[];
      items?: z.infer<typeof KvStaticItemSchema>[];
    }
  | {
      type: "details";
      id?: string;
      summary: string;
      open?: boolean;
      body: NodeSpec[];
    }
  | {
      type: "code";
      title?: string;
      value: string | RefSpec;
    }
  | {
      type: "progress";
      value: number | RefSpec;
      max?: number;
      tone?: Tone;
      label?: string;
    }
  | {
      type: "empty";
      title: string;
      description?: string;
      icon?: IconName;
      action?: ActionSpec;
    }
  | {
      type: "skeleton";
      lines?: number;
      width?: string;
    }
  | {
      type: "form";
      id?: string;
      tool: string;
      args?: Record<string, z.infer<typeof ScalarOrRef>>;
      keepValues?: boolean;
      submitLabel?: string;
      fields: z.infer<typeof FormFieldSchema>[];
    }
  | {
      type: "menu";
      id: string;
      items: z.infer<typeof MenuItemSpecSchema>[];
    }
  | {
      type: "dialog";
      id: string;
      title: string;
      description?: string;
      tool: string;
      args?: Record<string, z.infer<typeof ScalarOrRef>>;
      submitLabel?: string;
      fields: z.infer<typeof FormFieldSchema>[];
    }
  | {
      type: "drawer";
      id: string;
      title: string;
      description?: string;
      bind: { source: string; key: string; equals: RefSpec };
      body: NodeSpec[];
      actions?: ActionSpec[];
    };

export const NodeSpecSchema: z.ZodType<NodeSpec> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("stack"), gap: z.number().optional(), body: z.array(NodeSpecSchema) }),
    z.object({
      type: z.literal("row"),
      gap: z.number().optional(),
      between: z.boolean().optional(),
      body: z.array(NodeSpecSchema),
    }),
    z.object({
      type: z.literal("grid"),
      min: z.number().positive().optional(),
      gap: z.number().optional(),
      body: z.array(NodeSpecSchema),
    }),
    z.object({ type: z.literal("separator") }),
    z.object({
      type: z.literal("text"),
      value: z.union([z.string(), RefSchema]),
      style: z.enum(["body", "muted", "mono", "kbd"]).optional(),
    }),
    z.object({ type: z.literal("icon"), name: IconSchema, label: z.string().optional() }),
    z.object({
      type: z.literal("badges"),
      items: z.array(
        z.object({
          label: z.string(),
          tone: ToneSchema.optional(),
          dot: z.boolean().optional(),
          outline: z.boolean().optional(),
        }),
      ),
      dots: z
        .array(z.object({ tone: ToneSchema.optional(), pulse: z.boolean().optional(), label: z.string().optional() }))
        .optional(),
    }),
    z.object({
      type: z.literal("stats"),
      min: z.number().positive().optional(),
      items: z.array(
        z.object({
          label: z.string(),
          value: z.union([z.string(), z.number(), RefSchema]),
          delta: z.string().optional(),
          tone: ToneSchema.optional(),
        }),
      ),
    }),
    z.object({
      type: z.literal("toolbar"),
      between: z.boolean().optional(),
      controls: z.array(
        z.discriminatedUnion("type", [
          z.object({
            type: z.literal("input"),
            param: z.string(),
            placeholder: z.string().optional(),
            debounce: z.number().nonnegative().optional(),
          }),
          z.object({
            type: z.literal("select"),
            param: z.string(),
            options: z.array(OptionSchema),
          }),
          z.object({
            type: z.literal("button"),
            action: ActionSpecSchema,
          }),
        ]),
      ),
    }),
    z.object({
      type: z.literal("table"),
      id: z.string().min(1),
      source: z.string().min(1).optional(),
      rows: z.array(z.record(z.string(), z.unknown())).optional(),
      rowKey: z.string().min(1),
      where: z.record(z.string(), z.unknown()).optional(),
      search: z.object({ param: z.string(), fields: z.array(z.string()).min(1) }).optional(),
      pageSize: z.number().int().positive().optional(),
      pageParam: z.string().optional(),
      empty: z
        .object({
          title: z.string(),
          description: z.string().optional(),
          icon: IconSchema.optional(),
          action: ActionSpecSchema.optional(),
        })
        .optional(),
      columns: z.array(TableColumnSchema).min(1),
      rowActions: z.array(ActionSpecSchema).optional(),
      actionsWidth: z.string().optional(),
    }),
    z.object({
      type: z.literal("tabs"),
      id: z.string().min(1),
      card: z.boolean().optional(),
      tabs: z.array(z.object({ label: z.string(), body: z.array(NodeSpecSchema) })).min(1),
    }),
    z.object({
      type: z.literal("card"),
      title: z.string().optional(),
      description: z.string().optional(),
      flush: z.boolean().optional(),
      actions: z.array(ActionSpecSchema).optional(),
      body: z.array(NodeSpecSchema),
    }),
    z.object({
      type: z.literal("kv"),
      cols: z.number().int().positive().optional(),
      omitEmpty: z.boolean().optional(),
      source: z.string().optional(),
      fields: z.array(KvFieldSchema).optional(),
      items: z.array(KvStaticItemSchema).optional(),
    }),
    z.object({
      type: z.literal("details"),
      id: z.string().optional(),
      summary: z.string(),
      open: z.boolean().optional(),
      body: z.array(NodeSpecSchema),
    }),
    z.object({
      type: z.literal("code"),
      title: z.string().optional(),
      value: z.union([z.string(), RefSchema]),
    }),
    z.object({
      type: z.literal("progress"),
      value: z.union([z.number(), RefSchema]),
      max: z.number().positive().optional(),
      tone: ToneSchema.optional(),
      label: z.string().optional(),
    }),
    z.object({
      type: z.literal("empty"),
      title: z.string(),
      description: z.string().optional(),
      icon: IconSchema.optional(),
      action: ActionSpecSchema.optional(),
    }),
    z.object({
      type: z.literal("skeleton"),
      lines: z.number().int().positive().optional(),
      width: z.string().optional(),
    }),
    z.object({
      type: z.literal("form"),
      id: z.string().optional(),
      tool: z.string().min(1),
      args: z.record(z.string(), ScalarOrRef).optional(),
      keepValues: z.boolean().optional(),
      submitLabel: z.string().optional(),
      fields: z.array(FormFieldSchema),
    }),
    z.object({
      type: z.literal("menu"),
      id: z.string().min(1),
      items: z.array(MenuItemSpecSchema).min(1),
    }),
    z.object({
      type: z.literal("dialog"),
      id: z.string().min(1),
      title: z.string(),
      description: z.string().optional(),
      tool: z.string().min(1),
      args: z.record(z.string(), ScalarOrRef).optional(),
      submitLabel: z.string().optional(),
      fields: z.array(FormFieldSchema),
    }),
    z.object({
      type: z.literal("drawer"),
      id: z.string().min(1),
      title: z.string(),
      description: z.string().optional(),
      bind: z.object({ source: z.string(), key: z.string(), equals: RefSchema }),
      body: z.array(NodeSpecSchema),
      actions: z.array(ActionSpecSchema).optional(),
    }),
  ]),
);

export const ViewSpecSchema = z.object({
  name: z.string().min(1),
  title: z.string(),
  description: z.string().optional(),
  live: z.boolean().optional(),
  themeToggle: z.boolean().optional(),
  maxWidth: z.number().int().positive().optional(),
  reads: z.array(z.string()).min(1),
  actions: z.array(ActionSpecSchema).optional(),
  body: z.array(NodeSpecSchema),
  /** A short body shown in place of `body` when the viewer's `view` param is "summary": what a multi-target host's
   *  home page asks for. Without it, the full view is shown there. */
  summary: z.array(NodeSpecSchema).optional(),
});
export type ViewSpec = z.infer<typeof ViewSpecSchema>;

export type SpecUiOptions = Omit<UiOptions, "name" | "view" | "reads"> & {
  /** Optional parsers for legacy text-only read tools that do not return structuredContent. */
  parse?: Record<string, (result: any) => Record<string, unknown>>;
};

/** Machine-readable JSON Schema of Projector's declarative ViewSpec contract, for coding and runtime agents. */
export const specJsonSchema = () => z.toJSONSchema(ViewSpecSchema);

type EvalCtx = { data: Record<string, unknown>; params: Params; row?: Record<string, unknown> };

const getPath = (obj: unknown, path: string): unknown => {
  if (!path || path === ".") return obj;
  let cur: any = obj;
  for (const part of path.split(".")) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[part];
  }
  return cur;
};

const matchesWhere = (item: unknown, where: Record<string, unknown>, ctx: EvalCtx): boolean => {
  if (!item || typeof item !== "object") return false;
  for (const [k, raw] of Object.entries(where)) {
    const val = (item as Record<string, unknown>)[k];
    const target = resolveVal(raw, ctx);
    if (target === undefined || target === "" || target === "all") continue;
    if (val !== target) return false;
  }
  return true;
};

const isRef = (v: unknown): v is RefSpec =>
  typeof v === "object" && v !== null && ("$param" in v || "$row" in v || "$data" in v || "$count" in v);

const resolveVal = (v: unknown, ctx: EvalCtx): unknown => {
  if (!isRef(v)) return v;
  if ("$param" in v) return ctx.params[v.$param];
  if ("$row" in v) return getPath(ctx.row, v.$row);
  if ("$data" in v) return getPath(ctx.data, v.$data);
  if ("$count" in v) {
    const arr = getPath(ctx.data, v.$count);
    if (!Array.isArray(arr)) return 0;
    return v.where ? arr.filter((it) => matchesWhere(it, v.where!, ctx)).length : arr.length;
  }
  return undefined;
};

const resolveMap = (m: Record<string, unknown> | undefined, ctx: EvalCtx): Record<string, unknown> | undefined => {
  if (!m) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(m)) out[k] = resolveVal(v, ctx);
  return out;
};

const renderAction = (a: ActionSpec, ctx: EvalCtx): Html => {
  const act: Action = {
    tool: a.tool,
    args: resolveMap(a.args, ctx),
    set: resolveMap(a.set, ctx),
    close: a.close,
    confirm: a.confirm,
  };
  return Button(
    {
      ...act,
      variant: a.variant,
      size: a.size,
      disabled: a.disabled,
      icon: a.icon as IconName | undefined,
      label: a.ariaLabel ?? a.label,
      opens: a.opens,
    },
    ...(a.label ? [a.label] : []),
  );
};

const renderFormFields = (fields: z.infer<typeof FormFieldSchema>[], ctx: EvalCtx): Html[] =>
  fields.map((f) => {
    const val = resolveVal(f.value, ctx);
    if (f.kind === "textarea") {
      return Textarea({
        name: f.name,
        label: f.label,
        hint: f.hint,
        required: f.required,
        placeholder: f.placeholder,
        rows: f.rows,
        value: val,
      });
    }
    if (f.kind === "select") {
      return Select({
        name: f.name,
        label: f.label,
        hint: f.hint,
        required: f.required,
        options: f.options ?? [],
        value: val != null ? String(val) : undefined,
      });
    }
    if (f.kind === "checkbox" || f.kind === "switch") {
      return Checkbox({
        name: f.name,
        label: f.label,
        hint: f.hint,
        switch: f.kind === "switch",
        checked: Boolean(val),
      });
    }
    return Input({
      name: f.name,
      label: f.label,
      hint: f.hint,
      required: f.required,
      placeholder: f.placeholder,
      value: val,
    });
  });

const compileNode = (node: NodeSpec, ctx: EvalCtx): Html => {
  switch (node.type) {
    case "stack":
      return Stack({ gap: node.gap }, ...node.body.map((n) => compileNode(n, ctx)));

    case "row":
      return Row({ gap: node.gap, between: node.between }, ...node.body.map((n) => compileNode(n, ctx)));

    case "grid":
      return Grid({ min: node.min, gap: node.gap }, ...node.body.map((n) => compileNode(n, ctx)));

    case "separator":
      return Separator();

    case "text": {
      const val = resolveVal(node.value, ctx) ?? "";
      if (node.style === "muted") return Muted(val);
      if (node.style === "mono") return Mono(val);
      if (node.style === "kbd") return Kbd(String(val));
      return html`<p class="sm">${val}</p>`;
    }

    case "icon":
      return node.label ? Row({ gap: 8 }, Icon(node.name), Mono(node.label)) : Icon(node.name);

    case "badges":
      return html`<div class="row badges">${node.items.map((b) =>
        Badge({ tone: b.tone, dot: b.dot, outline: b.outline }, b.label),
      )}${node.dots?.map((d) => Dot({ tone: d.tone, pulse: d.pulse, label: d.label }))}</div>`;

    case "stats":
      return Grid(
        { min: node.min ?? 160 },
        ...node.items.map((it) =>
          Stat({ label: it.label, value: resolveVal(it.value, ctx) ?? 0, delta: it.delta, tone: it.tone }),
        ),
      );

    case "toolbar":
      return Row(
        { between: node.between },
        ...node.controls.map((c) => {
          if (c.type === "input") {
            return html`<div class="grow">${Input({
              name: c.param,
              value: String(ctx.params[c.param] ?? ""),
              placeholder: c.placeholder,
              set: true,
              debounce: c.debounce ?? 150,
            })}</div>`;
          }
          if (c.type === "select") {
            return Select({
              name: c.param,
              value: String(ctx.params[c.param] ?? ""),
              options: c.options,
              set: true,
            });
          }
          return renderAction(c.action, ctx);
        }),
      );

    case "table": {
      const raw = node.rows ?? (node.source ? getPath(ctx.data, node.source) : []);
      let rows = Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
      if (node.where) rows = rows.filter((r) => matchesWhere(r, node.where!, ctx));
      if (node.search) {
        const q = String(ctx.params[node.search.param] ?? "")
          .trim()
          .toLowerCase();
        if (q) {
          rows = rows.filter((r) =>
            node.search!.fields.some((f) =>
              String(getPath(r, f) ?? "")
                .toLowerCase()
                .includes(q),
            ),
          );
        }
      }
      let pager: Html | null = null;
      if (node.pageSize) {
        const key = node.pageParam ?? "page";
        const totalPages = Math.max(1, Math.ceil(rows.length / node.pageSize));
        const page = Math.min(totalPages, Math.max(1, Number(ctx.params[key] ?? 1) || 1));
        rows = rows.slice((page - 1) * node.pageSize, page * node.pageSize);
        if (totalPages > 1) pager = Pagination({ page, totalPages, param: key });
      }
      const columns = node.columns.map((col) => ({
        label: col.label,
        width: col.width,
        align: col.align,
        mono: col.render === "mono",
        cell: (r: Record<string, unknown>) => {
          const val = getPath(r, col.field);
          const key = String(val ?? "");
          if (col.render === "bold") return html`<strong style="font-weight:500">${val}</strong>`;
          if (col.render === "badge") {
            return Badge({ tone: col.toneMap?.[key], dot: col.dot, outline: col.outline }, col.labelMap?.[key] ?? key);
          }
          if (col.render === "progress") return Progress({ value: Number(val) || 0, tone: col.toneMap?.[key] });
          return val;
        },
      }));
      if (node.rowActions?.length) {
        columns.push({
          label: "",
          width: node.actionsWidth ?? `${Math.max(56, node.rowActions.length * 64)}px`,
          align: "right",
          mono: false,
          cell: (r: Record<string, unknown>) =>
            Row({ gap: 4 }, ...node.rowActions!.map((a) => renderAction(a, { ...ctx, row: r }))),
        });
      }
      const tbl = Table<Record<string, unknown>>({
        id: node.id,
        rows,
        rowKey: (r) => String(getPath(r, node.rowKey) ?? ""),
        columns,
        empty: node.empty
          ? html`<div style="padding:16px 0">${Empty({
              title: node.empty.title,
              description: node.empty.description,
              icon: node.empty.icon,
              action: node.empty.action ? renderAction(node.empty.action, ctx) : undefined,
            })}</div>`
          : undefined,
      });
      return pager ? Stack({ gap: 12 }, tbl, pager) : tbl;
    }

    case "tabs": {
      const inner = Tabs({
        id: node.id,
        tabs: node.tabs.map((t) => ({
          label: t.label,
          content: Stack({ gap: 12 }, ...t.body.map((n) => compileNode(n, ctx))),
        })),
      });
      return node.card ? Card({ flush: true }, html`<div style="padding:4px 16px 12px">${inner}</div>`) : inner;
    }

    case "card": {
      const kids = node.body.map((n) => compileNode(n, ctx));
      return Card(
        {
          title: node.title,
          description: node.description,
          flush: node.flush,
          actions: node.actions?.length ? Row({}, ...node.actions.map((a) => renderAction(a, ctx))) : undefined,
        },
        !node.flush && kids.length > 1 ? Stack({ gap: 14 }, ...kids) : kids,
      );
    }

    case "kv": {
      const scalar = (v: unknown) => (typeof v === "boolean" ? String(v) : v);
      const isBlank = (v: unknown) => v == null || (typeof v === "string" && v.trim() === "");
      if (node.items) {
        return Kv({
          cols: node.cols,
          omitEmpty: node.omitEmpty,
          items: node.items.map((it) => ({
            label: it.label,
            value: scalar(resolveVal(it.value, ctx)),
            mono: it.mono,
          })),
        });
      }
      const target = (node.source ? getPath(ctx.data, node.source) : ctx.row) as Record<string, unknown> | undefined;
      return Kv({
        cols: node.cols,
        omitEmpty: node.omitEmpty,
        items: (node.fields ?? []).map((f) => {
          if (typeof f === "string") return { label: f, value: scalar(target ? getPath(target, f) : undefined) };
          const raw = target ? getPath(target, f.field) : undefined;
          const key = String(raw ?? "");
          const mapped = f.labelMap?.[key];
          if (isBlank(raw) && mapped === undefined) return { label: f.label, mono: f.mono, value: undefined };
          const display = mapped ?? scalar(raw);
          return {
            label: f.label,
            mono: f.mono,
            value: f.render === "badge" && !isBlank(display) ? Badge({ tone: f.toneMap?.[key] }, display) : display,
          };
        }),
      });
    }

    case "details":
      return Details(
        { id: node.id, summary: node.summary, open: node.open },
        Stack({ gap: 10 }, ...node.body.map((n) => compileNode(n, ctx))),
      );

    case "code": {
      const val = resolveVal(node.value, ctx);
      const text = typeof val === "string" ? val : JSON.stringify(val ?? null, null, 2);
      return Code({ title: node.title }, text);
    }

    case "progress":
      return Progress({
        value: Number(resolveVal(node.value, ctx)) || 0,
        max: node.max,
        tone: node.tone,
        label: node.label,
      });

    case "empty":
      return Empty({
        title: node.title,
        description: node.description,
        icon: node.icon,
        action: node.action ? renderAction(node.action, ctx) : undefined,
      });

    case "skeleton":
      return Skeleton({ lines: node.lines, width: node.width });

    case "form":
      return Form(
        { id: node.id, tool: node.tool, args: resolveMap(node.args, ctx), keepValues: node.keepValues },
        ...renderFormFields(node.fields, ctx),
        Row({}, Button({ type: "submit" }, node.submitLabel ?? "Save")),
      );

    case "menu":
      return Menu({
        id: node.id,
        items: node.items.map((it): MenuItem => {
          if (it === "-") return "-";
          return {
            label: it.label,
            icon: it.icon as IconName | undefined,
            kbd: it.kbd,
            danger: it.danger,
            href: it.href,
            tool: it.tool,
            args: resolveMap(it.args, ctx),
            set: resolveMap(it.set, ctx),
            close: it.close,
            confirm: it.confirm,
          };
        }),
      });

    case "dialog":
      return Dialog(
        { id: node.id, title: node.title, description: node.description },
        Form(
          { tool: node.tool, args: resolveMap(node.args, ctx), close: true },
          ...renderFormFields(node.fields, ctx),
          html`<div class="actions">${Close(node.id)}${Button({ type: "submit" }, node.submitLabel ?? "Submit")}</div>`,
        ),
      );

    case "drawer": {
      const list = getPath(ctx.data, node.bind.source);
      const want = resolveVal(node.bind.equals, ctx);
      const match = Array.isArray(list)
        ? ((list as Record<string, unknown>[]).find((it) => String(getPath(it, node.bind.key)) === String(want)) ??
          (list[0] as Record<string, unknown> | undefined))
        : undefined;
      const itemCtx: EvalCtx = { ...ctx, row: match };
      return Drawer(
        { id: node.id, title: node.title, description: node.description },
        match
          ? Stack(
              { gap: 14 },
              ...node.body.map((n) => compileNode(n, itemCtx)),
              html`<div class="actions">${Close(node.id, "Close")}${node.actions?.map((a) => renderAction(a, itemCtx))}</div>`,
            )
          : Empty({ title: "Nothing selected" }),
      );
    }
  }
};

/**
 * Define a live Projector UI from a validated, declarative ViewSpec instead of hand-written HTML.
 * Compiles deterministically to Projector's components, morphing runtime, and MCP tool calls.
 */
export function defineSpecUi(rawSpec: ViewSpec, opts: SpecUiOptions = {}): Ui {
  const spec = ViewSpecSchema.parse(rawSpec);
  const { parse, ...uiOpts } = opts;

  return defineUi({
    ...uiOpts,
    name: spec.name,
    reads: spec.reads,
    view: async ({ call, params }) => {
      const entries = await Promise.all(
        spec.reads.map(async (tool) => {
          const r = await call(tool);
          const parsed = parse?.[tool] ? parse[tool](r) : (r?.structuredContent ?? {});
          return [tool, parsed] as const;
        }),
      );
      const ctx: EvalCtx = { data: Object.fromEntries(entries), params };
      const short = params.view === "summary" && spec.summary;
      const actions = short
        ? []
        : [
            ...(spec.themeToggle !== false ? [ThemeToggle()] : []),
            ...(spec.actions?.map((a) => renderAction(a, ctx)) ?? []),
          ];
      return html`
        <div class="stack" style="--gap:20px;max-width:${spec.maxWidth ?? 880}px;margin:0 auto">
          ${Header({
            title: spec.title,
            description: spec.live
              ? html`<span class="row" style="--gap:6px">${Dot({ tone: "ok", pulse: true, label: "Live" })} ${spec.description ?? "Live"}</span>`
              : spec.description,
            actions: actions.length ? actions : undefined,
          })}
          ${(short || spec.body).map((node) => compileNode(node, ctx))}
        </div>
      `;
    },
  });
}
