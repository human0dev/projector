// defineHost: one web origin for several MCP servers, with no server of its own. It is an aggregation of self-rendering
// parts: each target renders its own view (p_sync), and the host only adds a nav, a home page and the link's label.
// It forwards every call with the token from the link, and reads no tool result.
import { CSS, WEB } from "./assets.js";
import { hash } from "./ui.js";
import { createWeb } from "./web.js";
const HOST_CSS = ".p-nav{display:flex;flex-wrap:wrap;align-items:center;gap:4px;max-width:880px;margin:0 auto 16px;padding-bottom:8px;border-bottom:1px solid var(--p-line);font-size:13px}.p-nav a{padding:4px 8px;border-radius:var(--p-r-sm);color:var(--p-fg-2);text-decoration:none}.p-nav a[aria-current]{color:var(--p-fg);background:var(--p-bg-2)}.p-nav span{margin-left:auto;color:var(--p-fg-2)}.p-home section{max-width:880px;margin:0 auto 40px}.p-home .btn{margin-top:12px;text-decoration:none}";
const web = (o, more = {}) => {
    if (!o.origin)
        throw new Error("A host needs an origin.");
    const css = CSS + HOST_CSS + (more.css ?? "");
    return createWeb({
        name: o.name,
        targets: [],
        runtime: WEB,
        tag: hash(css + WEB),
        state: (s) => `<script type="application/json" id="p-state">${JSON.stringify(s).replace(/</g, "\\u003c")}</script>`,
        local: async () => {
            throw new Error("A host has no server of its own.");
        },
        ...more,
        css,
    }, { ...o, base: o.base ?? "" });
};
/** A web host for several MCP servers: route requests to `fetch` (or `node`), and make links with `link` or `mintHostLink`. */
export function defineHost(o) {
    const names = new Set(o.targets.map((t) => t.name));
    if (!o.targets.length || names.size < o.targets.length || o.targets.some((t) => !/^(?![al]$)[\w-]+$/.test(t.name)))
        throw new Error('A host needs targets with unique names of letters, digits, "-" and "_", other than "a" and "l".');
    const { fetch, node, link } = web(o, { title: o.title, targets: o.targets, css: o.css });
    return { fetch, node, link: (a) => link(a) };
}
/** A single-use link the host defined with the same `name`, `origin`, `secret` and `base` accepts, made anywhere
 *  (Web Crypto only). The host's `claim` keeps it single-use. */
export const mintHostLink = (o, a) => web(o).link(a);
