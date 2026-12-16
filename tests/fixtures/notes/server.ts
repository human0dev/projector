import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { store, userOf } from "./store.ts";
import { ui } from "./ui.ts";

export function createServer() {
  const server = ui.attach(new McpServer({ name: "notes", version: "1.0.0" }));

  server.registerTool(
    "add_note",
    {
      description: "Create a note",
      inputSchema: z.object({ title: z.string(), body: z.string() }),
    },
    async ({ title, body }, ctx) => {
      const n = store.add(userOf(ctx), title, body);
      return { content: [{ type: "text", text: `Created note #${n.id}: ${n.title}` }] };
    },
  );

  server.registerTool(
    "list_notes",
    {
      description: "List all notes",
      inputSchema: z.object({}),
    },
    async (_args, ctx) => ({
      content: [
        {
          type: "text",
          text:
            store
              .list(userOf(ctx))
              .map((n) => `#${n.id}${n.pinned ? " (pinned)" : ""} ${n.title}`)
              .join("\n") || "No notes",
        },
      ],
    }),
  );

  server.registerTool(
    "pin_note",
    {
      description: "Toggle pin on a note",
      inputSchema: z.object({ id: z.coerce.number() }),
    },
    async ({ id }, ctx) => {
      const n = store.pin(userOf(ctx), id);
      return { content: [{ type: "text", text: n ? `#${n.id} pinned=${n.pinned}` : "Not found" }] };
    },
  );

  return server;
}

const handler = createMcpHandler(createServer);
export const handleMcp = (request: Request): Promise<Response> => handler.fetch(request);
