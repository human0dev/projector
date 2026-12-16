import { McpServer } from "@modelcontextprotocol/server";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { defineSpecUi, specJsonSchema, type ViewSpec } from "../dist/index.js";
import { testUi } from "../dist/testing.js";
import { createServer as createGalleryServer } from "../examples/gallery/src/server.ts";
import { createServer as createNotesServer } from "./fixtures/notes/server.ts";

describe("defineSpecUi declarative contract", () => {
  test("validates ViewSpec at definition time and exposes JSON Schema", () => {
    const schema = specJsonSchema() as Record<string, unknown>;
    expect(schema).toBeTruthy();
    expect(schema.type).toBe("object");

    // Missing required rowKey on table throws a Zod error immediately
    expect(() =>
      defineSpecUi({
        name: "bad",
        title: "Bad",
        reads: ["list"],
        body: [{ type: "table", id: "t", source: "list.items", columns: [{ label: "A", field: "a" }] } as any],
      }),
    ).toThrow();
  });

  test("compiles stats, search, pagination, table actions, drawer (Kv/Code), and dialog end to end", async () => {
    const items = [
      { id: 1, name: "Sync index", status: "ok", progress: 100 },
      { id: 2, name: "Rebuild cache", status: "bad", progress: 25 },
      { id: 3, name: "Prune logs", status: "ok", progress: 100 },
    ];

    const spec: ViewSpec = {
      name: "jobs",
      title: "Jobs",
      live: true,
      reads: ["list_jobs"],
      body: [
        {
          type: "stats",
          items: [
            { label: "Total", value: { $count: "list_jobs.jobs" } },
            { label: "Failed", value: { $count: "list_jobs.jobs", where: { status: "bad" } }, tone: "bad" },
          ],
        },
        {
          type: "toolbar",
          controls: [{ type: "input", param: "q", placeholder: "Search jobs" }],
        },
        {
          type: "table",
          id: "jobs-tbl",
          source: "list_jobs.jobs",
          rowKey: "id",
          search: { param: "q", fields: ["name"] },
          pageSize: 2,
          pageParam: "page",
          columns: [
            { label: "#", field: "id", render: "mono" },
            { label: "Name", field: "name", render: "bold" },
            { label: "Status", field: "status", render: "badge", toneMap: { ok: "ok", bad: "bad" } },
            { label: "Progress", field: "progress", render: "progress" },
          ],
          rowActions: [
            { label: "Inspect", set: { selected: { $row: "id" } }, opens: "job-drawer" },
            { label: "Delete", tool: "delete_job", args: { id: { $row: "id" } }, confirm: "Delete job?" },
          ],
        },
        {
          type: "drawer",
          id: "job-drawer",
          title: "Job Inspector",
          bind: { source: "list_jobs.jobs", key: "id", equals: { $param: "selected" } },
          body: [
            {
              type: "kv",
              cols: 2,
              fields: [
                { label: "ID", field: "id", mono: true },
                { label: "Name", field: "name" },
              ],
            },
            { type: "code", title: "job.json", value: { $row: "." } },
          ],
        },
        {
          type: "dialog",
          id: "new-job",
          title: "New job",
          tool: "add_job",
          fields: [{ name: "name", label: "Name", required: true }],
        },
      ],
    };

    const ui = defineSpecUi(spec, { web: false });
    const makeServer = () => {
      const s = ui.attach(new McpServer({ name: "jobs", version: "1.0.0" }));
      s.registerTool(
        "list_jobs",
        { description: "List jobs", annotations: { readOnlyHint: true }, inputSchema: z.object({}) },
        async () => ({ content: [{ type: "text", text: "ok" }], structuredContent: { jobs: items } }),
      );
      s.registerTool(
        "delete_job",
        { description: "Delete job", inputSchema: z.object({ id: z.coerce.number() }) },
        async ({ id }) => {
          const i = items.findIndex((x) => x.id === id);
          if (i >= 0) items.splice(i, 1);
          return { content: [{ type: "text", text: "deleted" }] };
        },
      );
      s.registerTool(
        "add_job",
        { description: "Add job", inputSchema: z.object({ name: z.string() }) },
        async ({ name }) => {
          items.push({ id: 4, name, status: "ok", progress: 100 });
          return { content: [{ type: "text", text: "added" }] };
        },
      );
      return s;
    };

    const t = await testUi(makeServer);
    try {
      const v = await t.mount({ page: 1, selected: 2 });
      expect(v.html()).toContain("<span>Total</span><strong>3</strong>");
      expect(v.html()).toContain("<span>Failed</span><strong>1</strong>");
      expect(v.html()).toContain("Page 1 of 2");
      expect(v.html()).toContain("Sync index");
      expect(v.html()).toContain("Rebuild cache");
      expect(v.html()).not.toContain('id="jobs-tbl-3"');
      expect(v.html()).toContain('p-confirm="Delete job?"');
      expect(v.html()).toContain('class="dialog drawer"');
      expect(v.html()).toContain('<dd class="mono">2</dd>');
      expect(v.html()).toContain("<header>job.json</header>");

      // Filter with q param
      await v.set({ q: "prune" });
      expect(v.html()).toContain("Prune logs");
      expect(v.html()).not.toContain("Sync index");

      // Delete job #2 through MCP tool
      await v.set({ q: "" });
      await v.click("delete_job", { id: 2 });
      expect(v.html()).toContain("<span>Total</span><strong>2</strong>");
      expect(v.html()).toContain("<span>Failed</span><strong>0</strong>");
    } finally {
      await t.close();
    }
  });

  test("notes fixture and gallery example both run cleanly on defineSpecUi", async () => {
    const tNotes = await testUi(createNotesServer);
    const tGallery = await testUi(createGalleryServer);
    try {
      await tNotes.agent.callTool({ name: "add_note", arguments: { title: "Built with defineSpecUi", body: "" } });
      const vn = await tNotes.mount();
      expect(vn.html()).toContain("Built with defineSpecUi");
      expect(vn.html()).toContain('id="notes-all"');
      expect(vn.html()).toContain('id="new-note"');

      const vg = await tGallery.mount();
      expect(vg.html()).toContain("Projector Component Library");
      expect(vg.html()).toContain('id="items-tbl"');
      expect(vg.html()).toContain('id="inspector-drawer"');
    } finally {
      await tNotes.close();
      await tGallery.close();
    }
  });
});
