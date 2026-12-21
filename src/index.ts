/** CSS strings. TOKENS + KIT is what every UI ships by default; use them with defineUi({ bare: true, css }). */
export { KIT, THEMES as themes, TOKENS } from "./assets.js";
export { defineHost, type HostLink, type HostOptions, mintHostLink } from "./host.js";
export { attrs, cx, esc, type Html, html, raw } from "./html.js";
export {
  type ActionSpec,
  ActionSpecSchema,
  defineSpecUi,
  type NodeSpec,
  NodeSpecSchema,
  RefSchema,
  type RefSpec,
  type SpecUiOptions,
  specJsonSchema,
  type ViewSpec,
  ViewSpecSchema,
} from "./spec.js";
export * from "./ui/components.js";
export {
  defineUi,
  type Extra,
  MCP_APP_MIME,
  type Params,
  type ReadTool,
  type SyncResult,
  type SyncState,
  type Ui,
  type UiOptions,
  type View,
  type ViewCtx,
  WEB_META,
} from "./ui.js";
export type { HostTarget, WebOptions } from "./web.js";
