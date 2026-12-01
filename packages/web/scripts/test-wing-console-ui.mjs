/**
 * Static smoke for Wing console cue UI strings / help / CSS hooks.
 *   node packages/web/scripts/test-wing-console-ui.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const app = read("packages/web/src/App.tsx");
assert.match(app, /ConsoleCueInspector/);
assert.match(app, /osc-desk-target/);
assert.match(app, /osc-dry-run-log/);
assert.match(app, /planConsoleFiresForCrossing/);
assert.match(app, /Dry-run/);
assert.match(app, /Behringer Wing/);

const inspector = read("packages/web/src/ConsoleCueInspector.tsx");
assert.match(inspector, /console-action-picker/);
assert.match(inspector, /Advanced OSC/);
assert.match(inspector, /Search snap/);
assert.match(inspector, /\+ Add action/);
// Numeric params: text draft (not controlled type=number) — negatives + sticky zero
assert.doesNotMatch(inspector, /type=["']number["']/);
assert.match(inspector, /isConsoleNumericDraft/);
assert.match(inspector, /parseConsoleNumericParam/);
assert.match(inspector, /inputMode=\{kind === "float" \? "decimal" : "numeric"\}/);
assert.match(inspector, /\.select\(\)/);
// Nested category chips for large pack browse
assert.match(inspector, /deriveCategoryChips/);
assert.match(inspector, /Action subcategory/);
assert.match(inspector, /console-cat-row-sub/);

const css = read("packages/web/src/styles.css");
assert.match(css, /\.console-inspector/);
assert.match(css, /\.osc-dry-log/);
assert.match(css, /\.console-cue-chip/);
assert.match(css, /\.console-cat-row-sub/);
assert.match(css, /\.console-picker-meta/);

const help = read("packages/web/src/helpContent.ts");
assert.match(help, /Behringer Wing/);
assert.match(help, /Dry-run/);
assert.match(help, /2223/);

const alpha = read("docs/alpha-testing.md");
assert.match(alpha, /Behringer Wing OSC/);
assert.match(alpha, /2223/);

console.log("test-wing-console-ui: ok");
