import { z } from "zod";
import { type IconName, type Tone } from "./ui/components.js";
import { type Ui, type UiOptions } from "./ui.js";
/** Dynamic reference resolved against view params, read-tool data, or the current table/drawer item. */
export declare const RefSchema: z.ZodUnion<readonly [z.ZodObject<{
    $param: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    $row: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    $data: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    $count: z.ZodString;
    where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strip>]>;
export type RefSpec = z.infer<typeof RefSchema>;
declare const ScalarOrRef: z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
    $param: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    $row: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    $data: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    $count: z.ZodString;
    where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strip>]>]>;
export declare const ActionSpecSchema: z.ZodObject<{
    label: z.ZodOptional<z.ZodString>;
    icon: z.ZodOptional<z.ZodEnum<{
        check: "check";
        chevron: "chevron";
        down: "down";
        external: "external";
        monitor: "monitor";
        moon: "moon";
        more: "more";
        pin: "pin";
        plus: "plus";
        refresh: "refresh";
        search: "search";
        sun: "sun";
        trash: "trash";
        x: "x";
    }>>;
    ariaLabel: z.ZodOptional<z.ZodString>;
    variant: z.ZodOptional<z.ZodEnum<{
        danger: "danger";
        ghost: "ghost";
        primary: "primary";
        secondary: "secondary";
    }>>;
    size: z.ZodOptional<z.ZodEnum<{
        md: "md";
        sm: "sm";
    }>>;
    disabled: z.ZodOptional<z.ZodBoolean>;
    tool: z.ZodOptional<z.ZodString>;
    args: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
        $param: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $row: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $data: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $count: z.ZodString;
        where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>]>]>>>;
    set: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
        $param: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $row: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $data: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $count: z.ZodString;
        where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>]>]>>>;
    opens: z.ZodOptional<z.ZodString>;
    close: z.ZodOptional<z.ZodBoolean>;
    confirm: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ActionSpec = z.infer<typeof ActionSpecSchema>;
declare const MenuItemSpecSchema: z.ZodUnion<readonly [z.ZodLiteral<"-">, z.ZodObject<{
    label: z.ZodString;
    icon: z.ZodOptional<z.ZodEnum<{
        check: "check";
        chevron: "chevron";
        down: "down";
        external: "external";
        monitor: "monitor";
        moon: "moon";
        more: "more";
        pin: "pin";
        plus: "plus";
        refresh: "refresh";
        search: "search";
        sun: "sun";
        trash: "trash";
        x: "x";
    }>>;
    kbd: z.ZodOptional<z.ZodString>;
    danger: z.ZodOptional<z.ZodBoolean>;
    href: z.ZodOptional<z.ZodString>;
    tool: z.ZodOptional<z.ZodString>;
    args: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
        $param: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $row: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $data: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $count: z.ZodString;
        where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>]>]>>>;
    set: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
        $param: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $row: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $data: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $count: z.ZodString;
        where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>]>]>>>;
    close: z.ZodOptional<z.ZodBoolean>;
    confirm: z.ZodOptional<z.ZodString>;
}, z.core.$strip>]>;
declare const FormFieldSchema: z.ZodObject<{
    name: z.ZodString;
    label: z.ZodString;
    kind: z.ZodOptional<z.ZodEnum<{
        checkbox: "checkbox";
        select: "select";
        switch: "switch";
        text: "text";
        textarea: "textarea";
    }>>;
    required: z.ZodOptional<z.ZodBoolean>;
    placeholder: z.ZodOptional<z.ZodString>;
    hint: z.ZodOptional<z.ZodString>;
    rows: z.ZodOptional<z.ZodNumber>;
    options: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodObject<{
        value: z.ZodString;
        label: z.ZodString;
    }, z.core.$strip>]>>>;
    value: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
        $param: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $row: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $data: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $count: z.ZodString;
        where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>]>]>>;
}, z.core.$strip>;
declare const TableColumnSchema: z.ZodObject<{
    label: z.ZodString;
    field: z.ZodString;
    render: z.ZodOptional<z.ZodEnum<{
        badge: "badge";
        bold: "bold";
        mono: "mono";
        progress: "progress";
        text: "text";
    }>>;
    width: z.ZodOptional<z.ZodString>;
    align: z.ZodOptional<z.ZodEnum<{
        left: "left";
        right: "right";
    }>>;
    toneMap: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodEnum<{
        bad: "bad";
        info: "info";
        neutral: "neutral";
        ok: "ok";
        warn: "warn";
    }>>>;
    labelMap: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    dot: z.ZodOptional<z.ZodBoolean>;
    outline: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
declare const KvFieldSchema: z.ZodUnion<readonly [z.ZodString, z.ZodObject<{
    label: z.ZodString;
    field: z.ZodString;
    mono: z.ZodOptional<z.ZodBoolean>;
    render: z.ZodOptional<z.ZodEnum<{
        badge: "badge";
        text: "text";
    }>>;
    toneMap: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodEnum<{
        bad: "bad";
        info: "info";
        neutral: "neutral";
        ok: "ok";
        warn: "warn";
    }>>>;
    labelMap: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
}, z.core.$strip>]>;
declare const KvStaticItemSchema: z.ZodObject<{
    label: z.ZodString;
    value: z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
        $param: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $row: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $data: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        $count: z.ZodString;
        where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strip>]>]>;
    mono: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export type NodeSpec = {
    type: "stack";
    gap?: number;
    body: NodeSpec[];
} | {
    type: "row";
    gap?: number;
    between?: boolean;
    body: NodeSpec[];
} | {
    type: "grid";
    min?: number;
    gap?: number;
    body: NodeSpec[];
} | {
    type: "separator";
} | {
    type: "text";
    value: string | RefSpec;
    style?: "body" | "muted" | "mono" | "kbd";
} | {
    type: "icon";
    name: IconName;
    label?: string;
} | {
    type: "badges";
    items: {
        label: string;
        tone?: Tone;
        dot?: boolean;
        outline?: boolean;
    }[];
    dots?: {
        tone?: Tone;
        pulse?: boolean;
        label?: string;
    }[];
} | {
    type: "stats";
    min?: number;
    items: {
        label: string;
        value: string | number | RefSpec;
        delta?: string;
        tone?: Tone;
    }[];
} | {
    type: "toolbar";
    between?: boolean;
    controls: ({
        type: "input";
        param: string;
        placeholder?: string;
        debounce?: number;
    } | {
        type: "select";
        param: string;
        options: (string | {
            value: string;
            label: string;
        })[];
    } | {
        type: "button";
        action: ActionSpec;
    })[];
} | {
    type: "table";
    id: string;
    source?: string;
    rows?: Record<string, unknown>[];
    rowKey: string;
    where?: Record<string, unknown>;
    search?: {
        param: string;
        fields: string[];
    };
    pageSize?: number;
    pageParam?: string;
    empty?: {
        title: string;
        description?: string;
        icon?: IconName;
        action?: ActionSpec;
    };
    columns: z.infer<typeof TableColumnSchema>[];
    rowActions?: ActionSpec[];
    actionsWidth?: string;
} | {
    type: "tabs";
    id: string;
    card?: boolean;
    tabs: {
        label: string;
        body: NodeSpec[];
    }[];
} | {
    type: "card";
    title?: string;
    description?: string;
    flush?: boolean;
    actions?: ActionSpec[];
    body: NodeSpec[];
} | {
    type: "kv";
    cols?: number;
    omitEmpty?: boolean;
    source?: string;
    fields?: z.infer<typeof KvFieldSchema>[];
    items?: z.infer<typeof KvStaticItemSchema>[];
} | {
    type: "details";
    id?: string;
    summary: string;
    open?: boolean;
    body: NodeSpec[];
} | {
    type: "code";
    title?: string;
    value: string | RefSpec;
} | {
    type: "progress";
    value: number | RefSpec;
    max?: number;
    tone?: Tone;
    label?: string;
} | {
    type: "empty";
    title: string;
    description?: string;
    icon?: IconName;
    action?: ActionSpec;
} | {
    type: "skeleton";
    lines?: number;
    width?: string;
} | {
    type: "form";
    id?: string;
    tool: string;
    args?: Record<string, z.infer<typeof ScalarOrRef>>;
    keepValues?: boolean;
    submitLabel?: string;
    fields: z.infer<typeof FormFieldSchema>[];
} | {
    type: "menu";
    id: string;
    items: z.infer<typeof MenuItemSpecSchema>[];
} | {
    type: "dialog";
    id: string;
    title: string;
    description?: string;
    tool: string;
    args?: Record<string, z.infer<typeof ScalarOrRef>>;
    submitLabel?: string;
    fields: z.infer<typeof FormFieldSchema>[];
} | {
    type: "drawer";
    id: string;
    title: string;
    description?: string;
    bind: {
        source: string;
        key: string;
        equals: RefSpec;
    };
    body: NodeSpec[];
    actions?: ActionSpec[];
};
export declare const NodeSpecSchema: z.ZodType<NodeSpec>;
export declare const ViewSpecSchema: z.ZodObject<{
    name: z.ZodString;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    live: z.ZodOptional<z.ZodBoolean>;
    themeToggle: z.ZodOptional<z.ZodBoolean>;
    maxWidth: z.ZodOptional<z.ZodNumber>;
    reads: z.ZodArray<z.ZodString>;
    actions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodOptional<z.ZodString>;
        icon: z.ZodOptional<z.ZodEnum<{
            check: "check";
            chevron: "chevron";
            down: "down";
            external: "external";
            monitor: "monitor";
            moon: "moon";
            more: "more";
            pin: "pin";
            plus: "plus";
            refresh: "refresh";
            search: "search";
            sun: "sun";
            trash: "trash";
            x: "x";
        }>>;
        ariaLabel: z.ZodOptional<z.ZodString>;
        variant: z.ZodOptional<z.ZodEnum<{
            danger: "danger";
            ghost: "ghost";
            primary: "primary";
            secondary: "secondary";
        }>>;
        size: z.ZodOptional<z.ZodEnum<{
            md: "md";
            sm: "sm";
        }>>;
        disabled: z.ZodOptional<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        args: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
            $param: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $row: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $count: z.ZodString;
            where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>]>]>>>;
        set: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
            $param: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $row: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $count: z.ZodString;
            where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>]>]>>>;
        opens: z.ZodOptional<z.ZodString>;
        close: z.ZodOptional<z.ZodBoolean>;
        confirm: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
    body: z.ZodArray<z.ZodType<NodeSpec, unknown, z.core.$ZodTypeInternals<NodeSpec, unknown>>>;
    summary: z.ZodOptional<z.ZodArray<z.ZodType<NodeSpec, unknown, z.core.$ZodTypeInternals<NodeSpec, unknown>>>>;
}, z.core.$strip>;
export type ViewSpec = z.infer<typeof ViewSpecSchema>;
export type SpecUiOptions = Omit<UiOptions, "name" | "view" | "reads"> & {
    /** Optional parsers for legacy text-only read tools that do not return structuredContent. */
    parse?: Record<string, (result: any) => Record<string, unknown>>;
};
/** Machine-readable JSON Schema of Projector's declarative ViewSpec contract, for coding and runtime agents. */
export declare const specJsonSchema: () => z.core.ZodStandardJSONSchemaPayload<z.ZodObject<{
    name: z.ZodString;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    live: z.ZodOptional<z.ZodBoolean>;
    themeToggle: z.ZodOptional<z.ZodBoolean>;
    maxWidth: z.ZodOptional<z.ZodNumber>;
    reads: z.ZodArray<z.ZodString>;
    actions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodOptional<z.ZodString>;
        icon: z.ZodOptional<z.ZodEnum<{
            check: "check";
            chevron: "chevron";
            down: "down";
            external: "external";
            monitor: "monitor";
            moon: "moon";
            more: "more";
            pin: "pin";
            plus: "plus";
            refresh: "refresh";
            search: "search";
            sun: "sun";
            trash: "trash";
            x: "x";
        }>>;
        ariaLabel: z.ZodOptional<z.ZodString>;
        variant: z.ZodOptional<z.ZodEnum<{
            danger: "danger";
            ghost: "ghost";
            primary: "primary";
            secondary: "secondary";
        }>>;
        size: z.ZodOptional<z.ZodEnum<{
            md: "md";
            sm: "sm";
        }>>;
        disabled: z.ZodOptional<z.ZodBoolean>;
        tool: z.ZodOptional<z.ZodString>;
        args: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
            $param: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $row: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $count: z.ZodString;
            where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>]>]>>>;
        set: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull, z.ZodUnion<readonly [z.ZodObject<{
            $param: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $row: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $data: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            $count: z.ZodString;
            where: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strip>]>]>>>;
        opens: z.ZodOptional<z.ZodString>;
        close: z.ZodOptional<z.ZodBoolean>;
        confirm: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
    body: z.ZodArray<z.ZodType<NodeSpec, unknown, z.core.$ZodTypeInternals<NodeSpec, unknown>>>;
    summary: z.ZodOptional<z.ZodArray<z.ZodType<NodeSpec, unknown, z.core.$ZodTypeInternals<NodeSpec, unknown>>>>;
}, z.core.$strip>>;
/**
 * Define a live Projector UI from a validated, declarative ViewSpec instead of hand-written HTML.
 * Compiles deterministically to Projector's components, morphing runtime, and MCP tool calls.
 */
export declare function defineSpecUi(rawSpec: ViewSpec, opts?: SpecUiOptions): Ui;
export {};
