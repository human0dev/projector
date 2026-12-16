import { defineSpecUi, themes } from "../../../dist/index.js";
import { handleMcp } from "./server.ts";
import { notesSpec, parseNotes } from "./spec.ts";

export const ui = defineSpecUi(notesSpec, {
  attachTo: ["list_notes"],
  css: themes.terminal,
  parse: { list_notes: parseNotes },
  web: {
    origin: process.env.UI_ORIGIN,
    secret: process.env.UI_SECRET,
    mcp: (req) => handleMcp(req),
  },
});
