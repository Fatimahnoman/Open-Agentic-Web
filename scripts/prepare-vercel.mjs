/**
 * Generates `public/site-config.json` for deployed builds (e.g. Vercel).
 *
 * `site-actions.js` resolves `./site-config.json` from its own module URL, so a
 * static file must carry the deployed FastAPI origin. When
 * NEXT_PUBLIC_API_BASE_URL is set at build time, this writes that origin into
 * the generated `public/site-config.json`. Without the variable, the committed
 * local-dev config (`http://localhost:8000`) is left untouched.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "");

if (apiBase) {
  writeFileSync(
    join(root, "public", "site-config.json"),
    `${JSON.stringify({ apiBase }, null, 2)}\n`,
    "utf8",
  );
  console.log(`Prepared public/site-config.json for ${apiBase}`);
}
