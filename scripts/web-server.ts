// Serves the gallery example in DEV=1 mode (`pnpm dev` -> http://localhost:3000/dev),
// or the Notes test fixture in non-DEV mode (`pnpm test:web`).
import http from "node:http";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";

process.env.UI_ORIGIN ??= "http://localhost:3000"; // this file serves ui.site.node there
process.env.UI_SECRET ??= "test-only-secret-never-use-in-production-0123";
// Imported after env is set so ui.ts picks up UI_ORIGIN and UI_SECRET.
const GALLERY = "../examples/gallery/dist/";
const { createServer } = process.env.DEV
  ? await import(`${GALLERY}server.js`)
  : await import("../tests/fixtures/notes/server.ts");
const { ui } = process.env.DEV ? await import(`${GALLERY}ui.js`) : await import("../tests/fixtures/notes/ui.ts");
const openTool = process.env.DEV ? "open_gallery_in_browser" : "open_notes_in_browser";

const [a, b] = InMemoryTransport.createLinkedPair();
await createServer().connect(b);
const agent = new Client({ name: "agent", version: "1" }, { capabilities: { elicitation: { form: {}, url: {} } } });
let lastUrl: string | null = null;
agent.setRequestHandler("elicitation/create", async (req) => {
  lastUrl = (req.params as { url?: string }).url ?? null;
  return { action: "accept" };
});
await agent.connect(a);

const devSession = async (res: http.ServerResponse) => {
  await agent.callTool({ name: openTool, arguments: {} });
  const r = await ui.site.fetch(new Request(lastUrl!, { method: "POST" }));
  res.writeHead(303, { Location: r.headers.get("location")!, "Set-Cookie": r.headers.get("set-cookie")! });
  res.end();
};

http
  .createServer(async (req, res) => {
    if (process.env.DEV && (req.url === "/dev" || req.url === "/")) return devSession(res);
    if (
      process.env.DEV &&
      req.url?.split("?")[0] === "/ui/" &&
      req.method === "GET" &&
      (await ui.site.fetch(new Request("http://localhost:3000/ui/", { headers: { cookie: req.headers.cookie ?? "" } })))
        .status === 401
    ) {
      res.writeHead(303, { Location: "/dev" });
      return res.end();
    }
    if (req.url === "/agent" && req.method === "POST") {
      let s = "";
      for await (const c of req) s += c;
      const r = await agent.callTool(JSON.parse(s));
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ...r, elicitedUrl: lastUrl }));
    }
    ui.site.node(req, res);
  })
  .listen(3000, "127.0.0.1", () => {
    console.log("ready");
    if (process.env.DEV) console.log("  Component library: http://localhost:3000/dev");
  }); // loopback only: /dev and /agent are unauthenticated test routes, never deploy this file
