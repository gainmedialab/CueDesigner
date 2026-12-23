/**
 * Broader desk exports — Eos / Hog / Avolites / FireOne (+ existing packs).
 *   npm run test:desk-exports
 */
import assert from "node:assert/strict";
import {
  EXPORT_FORMATS,
  buildExportPack,
  createCue,
  createProject,
  projectViewForSong,
  exportAvolites,
  exportEosAscii,
  exportFireControlG3,
  exportFireOne,
  exportHog,
  exportMagicQ,
  exportSfxFinale,
  placeCue,
} from "../dist/index.js";

const project = projectViewForSong(createProject("Desk Export Test"));
const [pyro, lighting] = project.departments;
assert.ok(pyro && lighting);

let cues = [];
cues = placeCue(
  cues,
  createCue({
    id: "c1",
    tAbs: 10,
    departmentId: lighting.id,
    cueNoDept: "5.1",
    label: "Wash",
    fadeSec: 2,
  }),
);
cues = placeCue(
  cues,
  createCue({
    id: "c2",
    tAbs: 12.5,
    departmentId: pyro.id,
    cueNoDept: "12",
    label: "Hit",
    fields: { prefireSec: 0.5, module: "2", pin: "7", partNumber: "G2SH1001" },
  }),
);

const show = {
  ...project,
  cues,
  settings: {
    ...project.settings,
    fps: "25",
    showTcOffsetSec: 3600, // 1:00:00:00
  },
};

// --- catalog includes Phase 2 targets ---
{
  const ids = EXPORT_FORMATS.map((f) => f.id);
  for (const id of ["eos", "hog", "avolites", "fireone", "firecontrol-g3"]) {
    assert.ok(ids.includes(id), `missing format ${id}`);
  }
  assert.equal(
    EXPORT_FORMATS.find((f) => f.id === "eos")?.certification,
    "certified",
  );
  assert.equal(
    EXPORT_FORMATS.find((f) => f.id === "avolites")?.certification,
    "best-effort",
  );
  assert.equal(
    EXPORT_FORMATS.find((f) => f.id === "fireone")?.pyroSafety,
    true,
  );
  assert.equal(
    EXPORT_FORMATS.find((f) => f.id === "firecontrol-g3")?.label,
    "FireControl G3 XML",
  );
  assert.equal(
    EXPORT_FORMATS.find((f) => f.id === "firecontrol-g3")?.pyroSafety,
    true,
  );
}

// --- Eos USITT ASCII ---
{
  const file = exportEosAscii(show)[0];
  assert.equal(file.filename, "Desk_Export_Test_Eos.asc");
  assert.match(file.content, /^Ident 3:0\r?\n/);
  assert.match(file.content, /Cue 5\.1/);
  assert.match(file.content, /Text 5\.1 Wash/);
  assert.match(file.content, /Up 2/);
  assert.match(file.content, /Down 2/);
  assert.match(file.content, /Cue 12/);
  assert.match(file.content, /! ShowTC 1:00:10:00/);
  assert.match(file.content, /EndData\r?\n?$/);
}

// --- Hog Reaper CSV (same TC layout as MagicQ) ---
{
  const hog = exportHog(show)[0];
  const magicq = exportMagicQ(show)[0];
  assert.equal(hog.filename, "Desk_Export_Test_Hog4.csv");
  assert.ok(hog.content.startsWith("#,Name,Start"));
  assert.match(hog.content, /5\.1 Wash/);
  assert.match(hog.content, /1:00:10:00/);
  // Body rows match MagicQ TC markers (same certified Reaper layout).
  const hogRows = hog.content.trim().split("\n").slice(1);
  const mqRows = magicq.content.trim().split("\n").slice(1);
  assert.deepEqual(hogRows, mqRows);
}

// --- Avolites Titan CSV ---
{
  const file = exportAvolites(show)[0];
  assert.equal(file.filename, "Desk_Export_Test_Avolites.csv");
  assert.ok(file.content.startsWith("Cue Number,Cue Legend,Timecode"));
  assert.match(file.content, /5\.1,5\.1 Wash,01:00:10:00/);
  // 12.5s + 1h offset @ 25fps → 1:00:12:13 (round 12.5*25 = 313 frames)
  assert.match(file.content, /12,12 Hit,01:00:12:13/);
}

// --- FireOne CSV ---
{
  const file = exportFireOne(show)[0];
  assert.equal(file.filename, "Desk_Export_Test_FireOne.csv");
  assert.ok(file.content.startsWith("Row ID,Launch Time,Delay,Event,Module,Cue,"));
  // Lighting auto-addressed first; pyro uses fields module=2 pin=7, prefire 0.5s
  const lines = file.content.trim().split(/\r?\n/);
  assert.equal(lines.length, 3); // header + 2 cues
  // Second cue (pyro): effect 12.5s, prefire 0.5 → launch 12.0s = 12000 ms, delay 500
  assert.match(lines[2], /^2,12000,500,0,2,7,1,G2SH1001,/);
  assert.match(lines[2], /Hit/);
  assert.match(lines[2], /deptCue=12/);
}

// --- SFX still works ---
{
  const sfx = exportSfxFinale(show)[0];
  assert.match(sfx.content, /12 Hit|Hit/);
  assert.match(sfx.content, /0\.50/);
}

// --- FireControl G3 XML (markers only; SFX CSV stays) ---
{
  const file = exportFireControlG3(show)[0];
  assert.equal(file.filename, "Desk_Export_Test_FireControl_G3.xml");
  assert.match(file.content, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n/);
  assert.match(
    file.content,
    /<CUELIST NAME="Desk Export Test" FPS="25" TIMER="smpte">/,
  );
  // Lighting 10s + 1h offset → 3610000 ms; pyro 12.5s + 1h → 3612500 ms
  assert.match(
    file.content,
    /<CUE IDX="1" TIME="3610000" NOTE="Lighting 5\.1 Wash" \/>/,
  );
  assert.match(
    file.content,
    /<CUE IDX="2" TIME="3612500" NOTE="Pyro\/SFX 12 Hit" \/>/,
  );
  assert.doesNotMatch(file.content, /<(DEVICE|EFFECT)\b/);
}

// --- buildExportPack multi-format ---
{
  const pack = buildExportPack(show, [
    "eos",
    "hog",
    "avolites",
    "fireone",
    "firecontrol-g3",
    "magicq",
  ]);
  assert.equal(pack.length, 6);
  const names = pack.map((f) => f.filename);
  assert.ok(names.some((n) => n.endsWith("_Eos.asc")));
  assert.ok(names.some((n) => n.endsWith("_Hog4.csv")));
  assert.ok(names.some((n) => n.endsWith("_Avolites.csv")));
  assert.ok(names.some((n) => n.endsWith("_FireOne.csv")));
  assert.ok(names.some((n) => n.endsWith("_FireControl_G3.xml")));
  assert.ok(names.some((n) => n.endsWith("_MagicQ.csv")));
}

// --- per-department Hog / Avolites ---
{
  const hog = exportHog(show, { perDepartment: true });
  assert.equal(hog.length, 2);
  assert.ok(hog.every((f) => f.formatId === "hog"));
  const avo = exportAvolites(show, {
    perDepartment: true,
    departmentIds: [lighting.id],
  });
  assert.equal(avo.length, 1);
  assert.match(avo[0].filename, /Lighting/);
}

console.log("test-desk-exports: ok");
