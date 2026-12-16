import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { store } from "./store.js";
import { ui } from "./ui.js";

export function createServer() {
  const server = ui.attach(new McpServer({ name: "gallery", version: "1.0.0" }));

  server.registerTool(
    "get_state",
    {
      description: "Read current component gallery state",
      annotations: { readOnlyHint: true },
      inputSchema: z.object({}),
    },
    async () => ({ content: [{ type: "text", text: "ok" }], structuredContent: store.get() }),
  );

  server.registerTool(
    "add_item",
    {
      description: "Add an item",
      inputSchema: z.object({
        name: z.string().min(1),
        env: z.enum(["prod", "staging", "dev"]).default("prod"),
        status: z.enum(["ok", "warn", "bad", "info"]).default("info"),
      }),
    },
    async ({ name, env, status }) => {
      const item = store.addItem(name, env, status);
      return { content: [{ type: "text", text: `Added #${item.id}` }] };
    },
  );

  server.registerTool(
    "delete_item",
    {
      description: "Delete an item",
      inputSchema: z.object({ id: z.coerce.number() }),
    },
    async ({ id }) => {
      store.deleteItem(id);
      return { content: [{ type: "text", text: `Deleted #${id}` }] };
    },
  );

  server.registerTool(
    "clear_done",
    {
      description: "Clear completed items",
      inputSchema: z.object({}),
    },
    async () => {
      store.clearDone();
      return { content: [{ type: "text", text: "Cleared completed items" }] };
    },
  );

  server.registerTool(
    "bump_progress",
    {
      description: "Advance or reset progress",
      inputSchema: z.object({ delta: z.coerce.number().optional(), reset: z.boolean().optional() }),
    },
    async ({ delta, reset }) => {
      const pct = store.bumpProgress(delta, reset);
      return { content: [{ type: "text", text: `Progress ${pct}%` }] };
    },
  );

  server.registerTool(
    "save_settings",
    {
      description: "Save gallery settings",
      inputSchema: z.object({
        project: z.string().min(1),
        region: z.string(),
        notes: z.string(),
        autoSync: z.boolean().optional(),
        strictMode: z.boolean().optional(),
      }),
    },
    async (args) => {
      store.saveSettings({
        project: args.project,
        region: args.region,
        notes: args.notes,
        autoSync: !!args.autoSync,
        strictMode: !!args.strictMode,
      });
      return { content: [{ type: "text", text: "Settings saved" }] };
    },
  );

  return server;
}

const handler = createMcpHandler(createServer);
export const handleMcp = (request: Request): Promise<Response> => handler.fetch(request);
