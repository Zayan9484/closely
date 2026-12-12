// Lets plain Node run app modules for tests and scripts:
//   node --import ./scripts/node-hooks.mjs ...
// - resolves the "@/..." path alias to ./src
// - resolves extensionless TypeScript imports (".ts", ".tsx", "/index.ts")
// - stubs "server-only" (Next.js resolves it itself; Node has no such package)
import { register } from "node:module";

const SRC = new URL("../src/", import.meta.url).href;

const hooks = `
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SRC = ${JSON.stringify(SRC)};
const EXTS = ["", ".ts", ".tsx", "/index.ts"];

function isFile(href) {
  try { return statSync(fileURLToPath(href)).isFile(); } catch { return false; }
}

function find(baseHref) {
  for (const ext of EXTS) if (isFile(baseHref + ext)) return baseHref + ext;
  return null;
}

export async function resolve(specifier, context, next) {
  if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
  let base = null;
  if (specifier.startsWith("@/")) base = SRC + specifier.slice(2);
  else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:"))
    base = new URL(specifier, context.parentURL).href;
  if (base) {
    const found = find(base);
    if (found) return { url: found, shortCircuit: true };
  }
  return next(specifier, context);
}
`;

register("data:text/javascript," + encodeURIComponent(hooks));
