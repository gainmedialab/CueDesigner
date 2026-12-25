/**
 * FireControl G3 XML — Khanta fixture vs the verified marker file.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-firecontrol-g3.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  EXPORT_FORMATS,
  buildExportPack,
  buildScopedExportPack,
  deserializeProject,
  exportFireControlG3,
  exportSfxFinale,
  projectViewForSong,
} from "../dist/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixtureDir = path.resolve(__dirname, "../fixtures");
const socdPath = path.join(fixtureDir, "khanta.socd");
const refPath = path.join(fixtureDir, "Khanta-markers.xml");

function parseCuelist(xml) {
  const decl = xml.match(/^<\?xml\s+version="1\.0"\s+encoding="UTF-8"\?>/);
  assert.ok(decl, "XML declaration must be UTF-8");
  const root = xml.match(
    /<CUELIST\s+NAME="([^"]*)"\s+FPS="([^"]*)"\s+TIMER="([^"]*)">/,
  );
  assert.ok(root, "root CUELIST NAME/FPS/TIMER");
  const cues = [
    ...xml.matchAll(
      /<CUE\s+IDX="(\d+)"\s+TIME="(\d+)"\s+NOTE="([^"]*)"\s*\/>/g,
    ),
  ].map((m) => ({
    idx: Number(m[1]),
    time: Number(m[2]),
    note: m[3],
  }));
  assert.equal(
    (xml.match(/<CUE\b/g) || []).length,
    cues.length,
    "every CUE is self-closing with only IDX, TIME, NOTE",
  );
  assert.doesNotMatch(xml, /<(DEVICE|EFFECT|MODULE|PIN)\b/i);
  return {
    name: root[1],
    fps: root[2],
    timer: root[3],
    cues,
  };
}

const catalog = EXPORT_FORMATS.find((f) => f.id === "firecontrol-g3");
assert.ok(catalog, "FireControl G3 XML is in EXPORT_FORMATS");
assert.equal(catalog.label, "FireControl G3 XML");
assert.equal(catalog.pyroSafety, true);

const { project } = deserializeProject(fs.readFileSync(socdPath, "utf8"));
const view = projectViewForSong(project);
const exported = exportFireControlG3(view)[0];
assert.equal(exported.filename, "Untitled_Show_FireControl_G3.xml");
assert.equal(exported.formatId, "firecontrol-g3");
assert.match(exported.mimeType, /utf-8/i);

const got = parseCuelist(exported.content);
const ref = parseCuelist(fs.readFileSync(refPath, "utf8"));

assert.equal(got.fps, "25");
assert.equal(got.timer, "smpte");
assert.equal(got.fps, ref.fps);
assert.equal(got.timer, ref.timer);
// Show name in khanta.socd is "Untitled Show"; the verified G3 file was saved
// as "Khanta - markers". Structure / IDX / TIME / NOTE are the contract.
assert.equal(got.name, "Untitled Show");
assert.equal(ref.name, "Khanta - markers");

assert.equal(got.cues.length, ref.cues.length);
assert.equal(got.cues.length, 26);

const TIME_TOLERANCE_MS = 1;
for (let i = 0; i < ref.cues.length; i++) {
  const a = got.cues[i];
  const b = ref.cues[i];
  assert.equal(a.idx, b.idx, `IDX ${b.idx}`);
  assert.equal(a.note, b.note, `NOTE at IDX ${b.idx}`);
  assert.ok(
    Math.abs(a.time - b.time) <= TIME_TOLERANCE_MS,
    `TIME at IDX ${b.idx}: got ${a.time}, ref ${b.time}`,
  );
}

// Mapping: cue tAbs + offset → ms (offset is 0 on this show).
assert.equal(Math.round((90.864 + 0) * 1000), 90864);
assert.equal(Math.round((94.364 + 0) * 1000), 94364);
assert.equal(got.cues[0].time, 90864);
assert.equal(got.cues[2].time, 94364);

// Department filter — same option other formats use.
const pyro = view.departments.find((d) => d.name === "Pyro/SFX");
assert.ok(pyro);
const pyroOnly = parseCuelist(
  exportFireControlG3(view, { departmentIds: [pyro.id] })[0].content,
);
assert.ok(pyroOnly.cues.length > 0);
assert.ok(pyroOnly.cues.every((c) => c.note.startsWith("Pyro/SFX ")));
assert.equal(
  pyroOnly.cues.length,
  view.cues.filter((c) => c.departmentId === pyro.id).length,
);

// SMPTE offset shifts TIME; FPS attribute follows the project rate.
const offsetView = {
  ...view,
  settings: { ...view.settings, showTcOffsetSec: 3600, fps: "30" },
};
const offsetXml = parseCuelist(exportFireControlG3(offsetView)[0].content);
assert.equal(offsetXml.fps, "30");
assert.equal(offsetXml.timer, "smpte");
assert.equal(offsetXml.cues[0].time, 90864 + 3_600_000);

// Markers with no assigned devices/effects still export.
assert.ok(view.cues.every((c) => !c.fields?.module && !c.fields?.pin));

// Existing SFX CSV pack is unchanged.
const sfx = exportSfxFinale(view)[0];
assert.equal(sfx.formatId, "sfx-finale");
assert.match(sfx.filename, /_SFX_Finale\.csv$/);

// Multi-song: same per-song folder scope as other desk formats.
const setlist = buildScopedExportPack(project, "setlist", ["firecontrol-g3"]);
const songFiles = setlist.filter((f) => f.filename.endsWith(".xml"));
assert.ok(songFiles.length >= 1);
assert.ok(songFiles.every((f) => f.filename.includes("/")));
assert.ok(setlist.some((f) => f.filename === "SETLIST_INDEX.txt"));
const activeOnly = buildScopedExportPack(project, "song", ["firecontrol-g3"]);
assert.equal(activeOnly.length, 1);
assert.equal(activeOnly[0].filename, "Untitled_Show_FireControl_G3.xml");

const pack = buildExportPack(view, ["firecontrol-g3", "sfx-finale", "fireone"]);
assert.equal(pack.length, 3);
assert.ok(pack.some((f) => f.formatId === "sfx-finale"));
assert.ok(pack.some((f) => f.formatId === "fireone"));

console.log("test-firecontrol-g3: ok");
console.log(
  JSON.stringify({
    cues: got.cues.length,
    first: got.cues[0],
    nameExported: got.name,
    nameReference: ref.name,
    timeMap: "round((tAbs + showTcOffsetSec) * 1000)",
  }),
);
