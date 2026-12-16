#!/usr/bin/env node
// mcp-projector spec
// mcp-projector preview <module> [params-json] [--dark] [--user=id] > out.html
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [cmd, mod, ...rest] = process.argv.slice(2);
if (cmd === "spec") {
  const { specJsonSchema } = await import("../dist/index.js");
  process.stdout.write(`${JSON.stringify(specJsonSchema(), null, 2)}\n`);
  process.exit(0);
}
if (cmd !== "preview" || !mod) {
  console.error(
    `usage:\n  mcp-projector spec\n  mcp-projector preview <module.js> ['{"param":"value"}'] [--dark] [--user=id]`,
  );
  process.exit(1);
}
const m = await import(pathToFileURL(resolve(mod)).href);
const ui = m.ui ?? m.default;
if (!ui?.preview) {
  console.error(`${mod} must export "ui" from defineUi() or defineSpecUi()`);
  process.exit(1);
}
const params = rest.find((a) => !a.startsWith("--"));
const user = rest.find((a) => a.startsWith("--user="))?.slice(7);
process.stdout.write(
  await ui.preview(params && JSON.parse(params), {
    theme: rest.includes("--dark") ? "dark" : rest.includes("--light") ? "light" : undefined,
    user,
  }),
);
process.exit(0);
