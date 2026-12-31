// Turns screenshot placeholders into images once the file exists in docs/images/.
// Placeholder (one line):  <!-- screenshot: gcp-library.png | Alt text -->
// Re-running is safe: an image already right after the placeholder is kept, a missing file is listed.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const images = join(root, "docs", "images");
const files = ["README.md", "README.pt-BR.md"].map((f) => join(root, f));
for (const lang of ["en", "pt-BR"]) {
  const dir = join(root, "docs", lang);
  if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.endsWith(".md")) files.push(join(dir, f));
}

const RE = /^(\s*)<!-- screenshot: ([\w.-]+\.(?:png|jpe?g|webp|gif)) \| (.+?) -->$/;
const missing = new Set();
let added = 0;
for (const file of files.filter(existsSync)) {
  const eol = readFileSync(file, "utf8").includes("\r\n") ? "\r\n" : "\n";
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  const out = [];
  let fenced = false;
  for (let i = 0; i < lines.length; i++) {
    out.push(lines[i]);
    if (lines[i].trimStart().startsWith("```")) fenced = !fenced;
    const m = !fenced && lines[i].match(RE);
    if (!m) continue;
    const [, indent, name, alt] = m;
    if (!existsSync(join(images, name))) {
      missing.add(name);
      continue;
    }
    const src = relative(dirname(file), join(images, name)).replace(/\\/g, "/");
    const img = `${indent}![${alt}](${src})`;
    if (lines[i + 1] === img) continue;
    if (lines[i + 1]?.trimStart().startsWith("![")) i++; // replace an outdated image line
    out.push(img);
    added++;
  }
  writeFileSync(file, out.join(eol));
}
console.log(`${added} image(s) added.`);
if (missing.size) console.log(`Still missing in docs/images/: ${[...missing].sort().join(", ")}`);
