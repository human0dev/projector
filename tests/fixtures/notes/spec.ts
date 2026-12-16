import type { ViewSpec } from "../../../dist/index.js";

export const parseNotes = (r: any) => ({
  notes: String(r.content?.[0]?.text ?? "")
    .split("\n")
    .flatMap((line) => {
      const m = /^#(\d+)( \(pinned\))? (.*)$/.exec(line);
      return m ? [{ id: Number(m[1]), pinned: !!m[2], title: m[3] }] : [];
    }),
});

const noteColumns = [
  { label: "#", field: "id", render: "mono" as const, width: "48px" },
  { label: "Note", field: "title", render: "bold" as const },
  {
    label: "Status",
    field: "pinned",
    render: "badge" as const,
    width: "110px",
    dot: true,
    toneMap: { true: "info" as const },
    labelMap: { true: "Pinned", false: "Note" },
  },
];

const noteActions = [
  {
    variant: "ghost" as const,
    size: "sm" as const,
    icon: "pin" as const,
    ariaLabel: "Toggle pin",
    tool: "pin_note",
    args: { id: { $row: "id" } },
  },
];

export const notesSpec: ViewSpec = {
  name: "notes",
  title: "Notes",
  description: "Live, shared with your assistant",
  live: true,
  reads: ["list_notes"],
  actions: [{ label: "New note", icon: "plus", opens: "new-note" }],
  body: [
    {
      type: "stats",
      min: 160,
      items: [
        { label: "Notes", value: { $count: "list_notes.notes" } },
        { label: "Pinned", value: { $count: "list_notes.notes", where: { pinned: true } } },
        { label: "Unpinned", value: { $count: "list_notes.notes", where: { pinned: false } } },
      ],
    },
    {
      type: "toolbar",
      controls: [{ type: "input", param: "q", placeholder: "Search notes", debounce: 150 }],
    },
    {
      type: "tabs",
      id: "view",
      card: true,
      tabs: [
        {
          label: "All",
          body: [
            {
              type: "table",
              id: "notes-all",
              source: "list_notes.notes",
              rowKey: "id",
              search: { param: "q", fields: ["title"] },
              columns: noteColumns,
              rowActions: noteActions,
              actionsWidth: "56px",
              empty: {
                title: "No notes yet",
                description: "Ask your assistant to add one, or create it here.",
                action: { label: "New note", variant: "secondary", size: "sm", opens: "new-note" },
              },
            },
          ],
        },
        {
          label: "Pinned",
          body: [
            {
              type: "table",
              id: "notes-pinned",
              source: "list_notes.notes",
              rowKey: "id",
              where: { pinned: true },
              search: { param: "q", fields: ["title"] },
              columns: noteColumns,
              rowActions: noteActions,
              actionsWidth: "56px",
              empty: {
                title: "Nothing pinned",
                description: "Ask your assistant to add one, or create it here.",
                action: { label: "New note", variant: "secondary", size: "sm", opens: "new-note" },
              },
            },
          ],
        },
      ],
    },
    {
      type: "dialog",
      id: "new-note",
      title: "New note",
      description: "Your assistant will see it straight away.",
      tool: "add_note",
      submitLabel: "Create",
      fields: [
        { name: "title", label: "Title", required: true, placeholder: "Ship the UI layer" },
        { name: "body", label: "Body", kind: "textarea", placeholder: "Optional", rows: 3 },
      ],
    },
  ],
};
