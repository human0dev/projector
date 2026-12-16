// Cloudflare Workers + D1 test fixture (run locally by tests/e2e/workers.test.ts via `wrangler dev`).
// @ts-expect-error cloudflare:workers is provided by workerd at runtime
import { env } from "cloudflare:workers";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { defineSpecUi, themes } from "mcp-projector";
import { z } from "zod";
import { notesSpec, parseNotes } from "./spec.ts";

const USER = "local";
const db = () => env.DB;

const ui = defineSpecUi(notesSpec, {
  attachTo: ["list_notes"],
  css: themes.terminal,
  parse: { list_notes: parseNotes },
  web: {
    origin: env.UI_ORIGIN,
    secret: env.UI_SECRET,
    claim: async (id, exp) => {
      await db().prepare("DELETE FROM used_links WHERE exp < ?").bind(Date.now()).run();
      return (
        (await db().prepare("INSERT OR IGNORE INTO used_links (id, exp) VALUES (?, ?)").bind(id, exp).run()).meta
          .changes === 1
      );
    },
    mcp: (req) => handleMcp(req),
  },
});

function createServer() {
  const server = ui.attach(new McpServer({ name: "notes", version: "1.0.0" }));

  server.registerTool(
    "add_note",
    {
      description: "Create a note",
      inputSchema: z.object({ title: z.string(), body: z.string() }),
    },
    async ({ title, body }) => {
      const id = (await db()
        .prepare("SELECT COALESCE(MAX(id), 0) + 1 AS id FROM notes WHERE user = ?")
        .bind(USER)
        .first("id"))!;
      await db()
        .prepare("INSERT INTO notes (user, id, title, body) VALUES (?, ?, ?, ?)")
        .bind(USER, id, title, body)
        .run();
      return { content: [{ type: "text", text: `Created note #${id}: ${title}` }] };
    },
  );

  server.registerTool(
    "list_notes",
    {
      description: "List all notes",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    async () => {
      const { results } = await db()
        .prepare("SELECT id, title, pinned FROM notes WHERE user = ? ORDER BY id")
        .bind(USER)
        .all();
      return {
        content: [
          {
            type: "text",
            text: results.map((n: any) => `#${n.id}${n.pinned ? " (pinned)" : ""} ${n.title}`).join("\n") || "No notes",
          },
        ],
      };
    },
  );

  server.registerTool(
    "pin_note",
    {
      description: "Toggle pin on a note",
      inputSchema: z.object({ id: z.coerce.number() }),
    },
    async ({ id }) => {
      const n = await db()
        .prepare("UPDATE notes SET pinned = 1 - pinned WHERE user = ? AND id = ? RETURNING id, pinned")
        .bind(USER, id)
        .first();
      return { content: [{ type: "text", text: n ? `#${n.id} pinned=${!!n.pinned}` : "Not found" }] };
    },
  );

  server.registerTool(
    "edit_note",
    {
      description: "Change a note's title, body, or both",
      inputSchema: z.object({ id: z.coerce.number(), title: z.string().optional(), body: z.string().optional() }),
    },
    async ({ id, title, body }) => {
      const n = await db()
        .prepare(
          "UPDATE notes SET title = COALESCE(?, title), body = COALESCE(?, body) WHERE user = ? AND id = ? RETURNING id, title",
        )
        .bind(title ?? null, body ?? null, USER, id)
        .first();
      return n
        ? { content: [{ type: "text", text: `Updated note #${n.id}: ${n.title}` }] }
        : { content: [{ type: "text", text: `No note #${id}` }], isError: true };
    },
  );

  return server;
}

const handleMcp = (request: Request): Promise<Response> => createMcpHandler(createServer).fetch(request);

export default {
  async fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/mcp") return handleMcp(request);
    if (pathname === "/ui" || pathname.startsWith("/ui/"))
      return (await ui.site!.fetch(request)) ?? new Response("Not found", { status: 404 });
    if (pathname === "/") return Response.redirect(new URL("/ui/", request.url).href, 302);
    return new Response("Not found", { status: 404 });
  },
};
