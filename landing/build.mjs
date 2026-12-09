// Bundler-free build: transpiles src/*.ts to ES modules and copies the page
// into dist/. The three.js import is rewritten to the vendored module path,
// so the browser resolves it through an import map without any bundler.
import ts from "typescript";
import { mkdir, readFile, writeFile, copyFile, readdir } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)));
const src = join(root, "src");
const dist = join(root, "dist");

await mkdir(dist, { recursive: true });

const files = (await readdir(src)).filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts"));
for (const f of files) {
  const code = await readFile(join(src, f), "utf8");
  const out = ts.transpileModule(code, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
      verbatimModuleSyntax: false,
    },
  }).outputText;
  // Map bare "three" to the import-map key used by index.html.
  const rewritten = out.replace(/from\s+["']three["']/g, 'from "three"');
  await writeFile(join(dist, f.replace(/\.ts$/, ".js")), rewritten);
}

// Copy CSS and HTML, rewriting the entry script to the compiled file.
await copyFile(join(src, "style.css"), join(dist, "style.css"));
let html = await readFile(join(root, "index.html"), "utf8");
// Remove the dev-only entry script; the built page loads main.js from <head>.
html = html.replace('<script type="module" src="/src/main.ts"></script>', "");
// Stylesheet and import map belong in <head> so they apply before first paint.
html = html.replace(
  "</head>",
  `    <link rel="stylesheet" href="/style.css" />
    <script type="importmap">{ "imports": { "three": "/vendor/three/three.module.js" } }</script>
    <script type="module" src="/main.js"></script>
  </head>`
);
// Write explicit UTF-8 so the Tamil text is not mis-decoded by the browser.
await writeFile(join(dist, "index.html"), html, { encoding: "utf8" });

console.log(`built ${files.length} modules into ${dist}`);
