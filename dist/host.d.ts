import { type HostTarget, type WebOptions } from "./web.js";
export type HostOptions = Pick<WebOptions, "linkTtl" | "sessionTtl" | "claim"> & {
    /** Short name: part of the cookie's name, and of what links and cookies are sealed to. */
    name: string;
    /** Shown in the nav and page titles. Default: `name`. */
    title?: string;
    /** Public origin, as `web.origin`: https (http only on localhost), no path. */
    origin: string;
    /** As `web.secret`: 32+ random characters. Whoever holds it can make links (`mintHostLink`). */
    secret: string;
    /** Mount path. Default "": the whole origin. */
    base?: string;
    /** The MCP servers shown, in nav order. Each is served at `<base>/<name>/`. Every one is sent the link's bearer token. */
    targets: HostTarget[];
    /** Extra CSS appended after the kit. */
    css?: string;
};
/** What a host link carries: the bearer token sent to every target, when it stops working (seconds since 1970), and a
 *  short label shown, escaped, on every page (such as who the person is a guest of). */
export type HostLink = {
    token: string;
    expiresAt?: number;
    label?: string;
};
/** A web host for several MCP servers: route requests to `fetch` (or `node`), and make links with `link` or `mintHostLink`. */
export declare function defineHost(o: HostOptions): {
    fetch: (req: Request) => Promise<Response | null>;
    node: (req: any, res: any, next?: () => void) => Promise<any>;
    link: (a: HostLink) => Promise<string>;
};
/** A single-use link the host defined with the same `name`, `origin`, `secret` and `base` accepts, made anywhere
 *  (Web Crypto only). The host's `claim` keeps it single-use. */
export declare const mintHostLink: (o: Pick<HostOptions, "name" | "origin" | "secret" | "base" | "linkTtl">, a: HostLink) => Promise<string>;
