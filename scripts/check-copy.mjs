// Fails the build if a dash-like character gets into the site's words or code.
// pup writes in short, lowercase, warm sentences and never uses em dashes, en dashes
// or their look-alikes. This file names them with escapes, so it passes its own check.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const SCAN = ["src", "worker", "public", "scripts", "index.html", "README.md", "CLAUDE.md", "wrangler.jsonc", "package.json"];
const EXT = new Set([".ts", ".tsx", ".css", ".html", ".md", ".txt", ".xml", ".json", ".jsonc", ".mjs", ".js", ".webmanifest", ".svg"]);
// every Unicode dash except the plain keyboard hyphen, plus the math minus
const isDash = (ch) => ch !== "-" && (/\p{Pd}/u.test(ch) || ch === "\u2212");
const ENTITY = /&(?:m|n)dash;|&#(?:8211|8212|x2013|x2014);|\\u(?:2013|2014)/i;

const hits = [];
function walk(path) {
  let st;
  try { st = statSync(path); } catch { return; }
  if (st.isDirectory()) {
    for (const name of readdirSync(path)) {
      if (name === "node_modules" || name === "dist" || name === ".wrangler") continue;
      walk(join(path, name));
    }
    return;
  }
  if (!EXT.has(extname(path))) return;
  readFileSync(path, "utf8").split("\n").forEach((line, i) => {
    if ([...line].some(isDash) || ENTITY.test(line)) hits.push(`${relative(root, path)}:${i + 1}: ${line.trim().slice(0, 100)}`);
  });
}
for (const entry of SCAN) walk(join(root, entry));

if (hits.length) {
  console.error("dash character found (pup never uses them):\n" + hits.map((h) => "  " + h).join("\n"));
  process.exit(1);
}
console.log("copy check ok: no em dashes, en dashes or look-alikes");
