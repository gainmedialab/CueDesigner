/**
 * Locked pyro/SFX safety copy + department name helper.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-pyro-safety-copy.mjs
 */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const coreDist = path.resolve(__dirname, "../dist/index.js");

const {
  EXPORT_FORMATS,
  PYRO_ACK_LABEL,
  PYRO_PLANNING_FIELDS_NOTE,
  PYRO_SAFETY_COPY,
  PYRO_SAFETY_FOOTER,
  isPyroSfxDepartmentName,
} = await import(pathToFileURL(coreDist).href);

assert.equal(
  PYRO_SAFETY_COPY,
  "Planning and export only. This software does not arm, enable, or fire pyrotechnic or SFX hardware.",
);
assert.equal(
  PYRO_SAFETY_FOOTER,
  "Planning only — does not arm or fire hardware.",
);
assert.match(PYRO_SAFETY_FOOTER, /Planning only/i);
assert.match(PYRO_SAFETY_FOOTER, /does not arm or fire/i);
assert.match(PYRO_ACK_LABEL, /does not arm, enable, or fire hardware/i);
assert.match(PYRO_PLANNING_FIELDS_NOTE, /planning data for the firing system/i);

const pyroFormats = EXPORT_FORMATS.filter((f) => f.pyroSafety);
assert.deepEqual(
  pyroFormats.map((f) => f.id).sort(),
  ["firecontrol-g3", "fireone", "sfx-finale"],
);
for (const fmt of pyroFormats) {
  assert.match(fmt.description, /Planning export only/i);
  assert.match(fmt.description, /does not arm or fire hardware/i);
}

assert.equal(isPyroSfxDepartmentName("Pyro/SFX"), true);
assert.equal(isPyroSfxDepartmentName("pyro"), true);
assert.equal(isPyroSfxDepartmentName("SFX Controllers"), true);
assert.equal(isPyroSfxDepartmentName("Pyrotechnics"), true);
assert.equal(isPyroSfxDepartmentName("Lighting"), false);
assert.equal(isPyroSfxDepartmentName("Audio"), false);
assert.equal(isPyroSfxDepartmentName(""), false);

console.log(
  JSON.stringify({
    ok: true,
    safetyCopyLocked: true,
    pyroFormats: pyroFormats.map((f) => f.id),
    deptHelper: true,
  }),
);
