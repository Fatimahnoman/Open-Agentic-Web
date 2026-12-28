/**
 * Copies the browser agent-network runtime and site action assets into Next.js `public/`.
 *
 * Serving them as static files (instead of bundling them through Webpack/Turbopack) is
 * intentional:
 *  - the runtime uses native browser ES modules and relative `import()` of
 *    `./generated/*.mjs` and `actions.module` (`./site-actions.js`);
 *  - `site-actions.js` resolves `./site-config.json` from `import.meta.url`;
 *  - `action-transport.js` requires `scope.base` origin to equal `location.origin`.
 *
 * Run via `npm run sync:runtime` (also runs automatically on `predev` and `prebuild`).
 */
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "agent-network");
const dest = join(root, "public");

const rootFiles = [
  "agent-manifest.json",
  "sflyra_labs.network.json",
  "sflyra_labs.hocon",
  "site-actions.js",
  "site-config.json",
  "links.json",
];

mkdirSync(dest, { recursive: true });

for (const file of rootFiles) {
  cpSync(join(source, file), join(dest, file));
}

for (const dir of ["runtime", "bridge"]) {
  cpSync(join(source, dir), join(dest, dir), { recursive: true });
}

console.log(`Synced agent-network runtime assets into ${dest}`);
