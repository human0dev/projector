// A multi-target host: one link and one cookie open several MCP servers at one origin. The host has no server of its
// own: each target renders its own view, and gets every call with the token the link carried.
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { defineHost, defineSpecUi, defineUi, html, mintHostLink } from "mcp-projector";
import { describe, expect, test } from "vitest";
import { err } from "./helpers.ts";

const O = "https://glass.test",
  SECRET = "host-secret-".repeat(4),
  LABEL = `User, guest of <b>agent/x</b> & "co"`,
  ESCAPED = "User, guest of &lt;b&gt;agent/x&lt;/b&gt; &amp; &quot;co&quot;";
const seen: string[] = [], // "<target>:<tool>:<token>" for every write a target ran
  db: Record<string, string[]> = { work: ["C-1"], notes: ["n1"] };
let down = false;

/** A target's own MCP endpoint: stateless, behind its own bearer check. */
const endpoint = (make: () => McpServer) => async (req: Request) => {
  const m = /^Bearer (tok-\w+)$/.exec(req.headers.get("authorization") ?? "");
  if (!m || down) return new Response(null, { status: m ? 503 : 401 });
  return createMcpHandler(make).fetch(req, {
    authInfo: { token: m[1], clientId: "app", scopes: [], extra: { sub: m[1] } },
  });
};
const tools = (name: string, s: McpServer) => {
  s.registerTool("list", { description: "read", annotations: { readOnlyHint: true } }, async () => ({
    content: [{ type: "text", text: db[name].join() }],
    structuredContent: { items: db[name].map((id) => ({ id })) },
  }));
  s.registerTool("add", { description: "write" }, async (x: any) => {
    seen.push(`${name}:add:${x.http?.authInfo?.token}`);
    db[name].push("new");
    return { content: [{ type: "text", text: "added" }] };
  });
  return s;
};
// One target is a spec UI with a summary body; the other is a plain UI with none.
const work = defineSpecUi(
  {
    name: "work",
    title: "Work",
    reads: ["list"],
    body: [
      { type: "table", id: "cards", source: "list.items", rowKey: "id", columns: [{ label: "Card", field: "id" }] },
    ],
    summary: [{ type: "stats", items: [{ label: "Cards open", value: { $count: "list.items" } }] }],
  },
  { web: false },
);
const notes = defineUi({
  name: "notes",
  web: false,
  view: async ({ user, call }) => html`<p>notes of ${user}: ${(await call("list")).content[0].text}</p>`,
});
const targets = [
  {
    name: "work",
    title: "Work",
    mcp: endpoint(() => tools("work", work.attach(new McpServer({ name: "work", version: "1" })))),
  },
  {
    name: "notes",
    title: "Notes <N>",
    mcp: endpoint(() => tools("notes", notes.attach(new McpServer({ name: "notes", version: "1" })))),
  },
];
const host = defineHost({ name: "glass", title: "Glass", origin: O, secret: SECRET, targets });
const CK = "__Host-p_glass";

const get = (path: string, c?: string) =>
  host.fetch(new Request(O + path, { headers: c ? { cookie: `${CK}=${c}` } : {} })) as Promise<Response>;
const post = (path: string, c: string, body = {}) =>
  host.fetch(
    new Request(O + path, {
      method: "POST",
      headers: { cookie: `${CK}=${c}`, "P-Req": "1" },
      body: JSON.stringify(body),
    }),
  ) as Promise<Response>;
const redeem = (u: string) =>
  host.fetch(new Request(u, { method: "POST", headers: { "sec-fetch-site": "same-origin" } })) as Promise<Response>;
const cookieOf = (r: Response) => new RegExp(`${CK}=([\\w-]+)`).exec(r.headers.get("set-cookie") ?? "")?.[1] ?? "";
const signIn = async (a = { token: "tok-ada", label: LABEL }) => cookieOf(await redeem(await host.link(a)));

describe("multi-target host", () => {
  test("one link opens both targets: the browser reads each target's view with the same cookie", async () => {
    const r = await redeem(await host.link({ token: "tok-ada" }));
    expect(r.status).toBe(303);
    expect(r.headers.get("location")).toBe("/");
    expect(r.headers.get("set-cookie")).toMatch(
      /^__Host-p_glass=[\w-]+; Path=\/; HttpOnly; SameSite=Strict; Max-Age=\d+; Secure$/,
    );
    const c = cookieOf(r);

    const w = await get("/work/", c);
    expect(w.status).toBe(200);
    expect(w.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    const wh = await w.text();
    expect(wh).toContain("C-1");
    expect(wh).toContain('"base":"/work"'); // the page's own checks and clicks go to this target
    const n = await (await get("/notes/", c)).text();
    expect(n).toContain("notes of tok-ada: n1");
    expect(n).toContain('"base":"/notes"');
    // The nav strip links home and every target, and marks where you are.
    for (const h of [wh, n]) expect(h).toContain('<a href="/">Glass</a>');
    expect(wh).toContain('<a href="/work/" aria-current="page">Work</a><a href="/notes/">Notes &lt;N&gt;</a>');

    // The page's runtime: a check and a click, each sent to its own target with the link's token.
    const s = await (await post("/notes/sync", c, { params: {} })).json();
    expect(s.html).toContain("notes of tok-ada: n1");
    expect((await post("/notes/tool/add", c)).status).toBe(200);
    expect((await post("/work/tool/add", c)).status).toBe(200);
    expect(seen).toEqual(["notes:add:tok-ada", "work:add:tok-ada"]);
    expect((await (await post("/work/sync", c, {})).json()).html).toContain("new");
  });

  test("no cookie, an unknown target and a target's refusal are all refused", async () => {
    expect((await get("/work/")).status).toBe(401);
    expect((await get("/")).status).toBe(401);
    const c = await signIn();
    expect((await get("/nope/", c)).status).toBe(404);
    expect((await post("/sync", c)).status).toBe(404);
    // A token every target refuses is signed out, on a target's page and on the home page.
    const bad = await signIn({ token: "nope", label: "" });
    expect((await get("/work/", bad)).status).toBe(401);
    expect((await get("/", bad)).status).toBe(401);
    expect((await post("/work/tool/add", bad)).status).toBe(401);
  });

  test("the link's label is on every page, escaped", async () => {
    const u = await host.link({ token: "tok-ada", label: LABEL });
    const pages = [await (await get(new URL(u).pathname)).text()]; // the Continue page
    const c = cookieOf(await redeem(u));
    for (const p of ["/", "/work/", "/notes/"]) pages.push(await (await get(p, c)).text());
    for (const h of pages) {
      expect(h).toContain(ESCAPED);
      expect(h).not.toContain("<b>agent/x</b>");
    }
  });

  test("a link made outside the host with the same secret opens it once, and never again", async () => {
    const u = await mintHostLink(
      { name: "glass", origin: O, secret: SECRET },
      { token: "tok-bob", expiresAt: Math.floor(Date.now() / 1000) + 600, label: "User, guest of bob" },
    );
    expect(u).toMatch(/^https:\/\/glass\.test\/l\/[\w-]+$/);
    const r = await redeem(u);
    expect(r.status).toBe(303);
    expect(+/Max-Age=(\d+)/.exec(r.headers.get("set-cookie")!)![1]).toBeLessThanOrEqual(600); // ends with the token
    const h = await (await get("/notes/", cookieOf(r))).text();
    expect(h).toContain("notes of tok-bob");
    expect(h).toContain("User, guest of bob");
    expect((await redeem(u)).status).toBe(410);
    // Another secret, another host name or an expired token makes a link this host does not accept.
    const other = { token: "tok-bob" };
    expect((await redeem(await mintHostLink({ name: "glass", origin: O, secret: "x".repeat(32) }, other))).status).toBe(
      410,
    );
    expect((await redeem(await mintHostLink({ name: "other", origin: O, secret: SECRET }, other))).status).toBe(410);
    expect(
      (await redeem(await mintHostLink({ name: "glass", origin: O, secret: SECRET }, { ...other, expiresAt: 1 })))
        .status,
    ).toBe(410);
    expect(await err(() => mintHostLink({ name: "glass", origin: O, secret: SECRET }, { token: "" }))).toContain(
      "no bearer token",
    );
  });

  test("the home page holds one view from each target: its summary, or its full view without one", async () => {
    const c = await signIn();
    const h = await (await get("/", c)).text();
    expect(h).toContain("Cards open"); // work's summary body
    expect(h).not.toContain('id="cards"'); // and not its full one
    expect(h).toContain("notes of tok-ada"); // notes has no summary: its full view
    expect(h).toContain('href="/work/">Open Work</a>');
    expect(h).toContain('href="/notes/">Open Notes &lt;N&gt;</a>');
    expect(h).toContain('<a href="/" aria-current="page">Glass</a>');
    expect(h).not.toContain('id="p-root"'); // two views on one page: neither is the runtime's root
    expect(h).not.toContain("<script src"); // the home page is not live
    // A target that is down leaves a note in its place; the page still shows.
    down = true;
    try {
      const d = await get("/", c);
      expect(d.status).toBe(200);
      expect((await d.text()).match(/Not available right now/g)).toHaveLength(2);
    } finally {
      down = false;
    }
  });

  test("a spec UI shows its summary body only when asked for it", async () => {
    const call = async () => ({ structuredContent: { items: [{ id: "C-1" }] } });
    expect(await work.render({ view: "summary" }, "u", call)).toContain("Cards open");
    expect(await work.render({}, "u", call)).not.toContain("Cards open");
    expect(await work.render({}, "u", call)).toContain('id="cards"');
  });

  test("targets need unique, routable names, and the host an origin and a secret", async () => {
    const def = (t: any[], more = {}) =>
      err(() => defineHost({ name: "g", origin: O, secret: SECRET, targets: t, ...more }));
    expect(await def([])).toContain("A host needs targets");
    expect(await def([targets[0], targets[0]])).toContain("unique names");
    expect(await def([{ ...targets[0], name: "l" }])).toContain("unique names");
    expect(await def([{ ...targets[0], name: "a/b" }])).toContain("unique names");
    expect(await def(targets, { secret: "short" })).toContain("web.secret");
    expect(await def(targets, { origin: "" })).toContain("origin");
    // A host mounted under a path keeps to it.
    const sub = defineHost({ name: "g", origin: O, secret: SECRET, base: "/glass", targets });
    expect(await sub.fetch(new Request(O + "/work/"))).toBeNull();
    expect(await sub.link({ token: "tok-ada" })).toMatch(/^https:\/\/glass\.test\/glass\/l\//);
  });
});
