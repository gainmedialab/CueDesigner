/**
 * Hog and Avolites Go C7: command, cue numbers, department scope, gates,
 * outcomes, save and load, and proof that the exports are untouched.
 *   npm run test:desk-go
 */
import assert from "node:assert/strict";
import {
  DESK_GO_KINDS,
  DESK_GO_PROFILES,
  createCue,
  createProject,
  decodeOscPacket,
  describeDeskGo,
  deserializeProject,
  deskGoCueNumber,
  deskGoRows,
  deskGoSkipText,
  encodeOscMessage,
  exportAvolites,
  exportHog,
  hogGoMessage,
  normalizeDeskGoBindings,
  placeCue,
  planDeskGoForCrossing,
  planNextDeskGo,
  projectViewForSong,
  resolveBoundDepartment,
  serializeProject,
  setDepartmentOscArmed,
  updateDeskGoBinding,
} from "../dist/index.js";

const created = createProject("Desk Go Test");
const view0 = projectViewForSong(created);
const [pyro, lighting, audio] = view0.departments;
let cues = [];
for (const [id, dept, tAbs, cueNoDept, label] of [
  ["p1", pyro, 4, "1", "Flame"],
  ["l1", lighting, 5, "1", "Wash"],
  ["a1", audio, 6, "1", "Track"],
  ["l51", lighting, 10, "5.10", "Chorus"],
  ["p5", pyro, 10, "5.1", "Hit"],
  ["l5a", lighting, 12, "5A", "Odd"],
  ["l6", lighting, 14, "6", "Off"],
]) {
  cues = placeCue(
    cues,
    createCue({ id, tAbs, departmentId: dept.id, cueNoDept, label }),
  );
}
cues = cues.map((c) =>
  c.id === "l6" ? { ...c, osc: { ...c.osc, armed: false } } : c,
);
const project = { ...view0, cues };

// --- defaults: dry-run on, Go on playhead off, Lighting pinned by id ---
for (const [kind, port] of [
  ["hog", 7001],
  ["avolites", 4430],
]) {
  assert.deepEqual(created.deskGo[kind], {
    host: "127.0.0.1",
    port,
    cueList: 1,
    departmentId: lighting.id,
    dryRun: true,
    fireEnabled: false,
  });
}
assert.equal(DESK_GO_PROFILES.hog.web, "Live Hog Go needs the desktop app");
assert.equal(
  DESK_GO_PROFILES.avolites.web,
  "Live Avolites Go needs the desktop app",
);

// --- Hog command, through real OSC bytes ---
const wire = hogGoMessage(1, "5.1");
const decoded = decodeOscPacket(encodeOscMessage(wire.address, wire.args));
assert.equal(decoded.address, "/hog/playback/go/0/1.5.1");
assert.deepEqual(decoded.args, []);

// --- cue numbers: never guess ---
for (const kind of DESK_GO_KINDS) {
  for (const [raw, want] of [
    ["5", "5"],
    ["5.10", "5.1"],
    ["5.0", "5"],
    [" 05.1 ", "5.1"],
    [".5", "0.5"],
    ["5A", null],
    ["5.1.2", null],
    ["-1", null],
    ["1/2", null],
    ["0", null],
    ["", null],
  ]) {
    assert.equal(deskGoCueNumber(kind, raw), want, `${kind} ${raw}`);
  }
}
assert.equal(deskGoCueNumber("hog", "12345.6789"), "12345.6789");
assert.equal(deskGoCueNumber("avolites", "12345"), null);
assert.equal(deskGoCueNumber("avolites", "1.2345"), null);

// --- crossing: gates and department scope ---
const armed = { ...created.deskGo.hog, fireEnabled: true };
const cross = (from, to, over = {}, p = project, mode = "edit") =>
  planDeskGoForCrossing("hog", p, from, to, { ...armed, ...over }, mode);
const none = { plans: [], skips: [] };

assert.deepEqual(cross(0, 20, { fireEnabled: false }), none);
assert.deepEqual(cross(20, 0), none, "backwards");
assert.deepEqual(cross(5, 9), none, "window excludes its start");
const all = cross(0, 20);
assert.deepEqual(
  all.plans.map((p) => p.cueNo),
  ["1", "5.1"],
  "Lighting only, although Pyro and Audio reuse the numbers",
);
assert.deepEqual(
  all.skips.map((s) => s.reason),
  ["cue-number", "cue-disarmed"],
);
assert.deepEqual(cross(0, 20, {}, project, "show"), all, "Show Mode still fires");

const pyroOnly = cross(0, 20, { departmentId: pyro.id });
assert.equal(pyroOnly.plans.length, 2);
assert.ok(pyroOnly.plans.every((p) => /Flame|Hit/.test(p.cueLabel)));

const muted = {
  ...project,
  departments: setDepartmentOscArmed(project.departments, lighting.id, false),
};
assert.equal(cross(0, 11, {}, muted).plans.length, 0);
assert.ok(
  cross(0, 11, {}, muted).skips.every((s) => s.reason === "department-disarmed"),
);

// A deleted department never falls back to another one.
const gone = {
  ...project,
  departments: project.departments.filter((d) => d.id !== lighting.id),
};
assert.equal(resolveBoundDepartment(gone.departments, armed), null);
assert.deepEqual(deskGoRows("hog", gone, armed), []);
assert.equal(cross(0, 5, {}, gone).plans.length, 0);
assert.equal(cross(0, 5, {}, gone).skips[0].reason, "department-missing");

// --- manual Go: next cue, same gates, works with Go on playhead off ---
const next = (t, p = project, mode = "edit") =>
  planNextDeskGo("avolites", p, t, created.deskGo.avolites, mode);
assert.equal(next(0).cueNo, "1");
assert.equal(next(5).cueNo, "1");
assert.equal(next(5.01).cueNo, "5.1");
assert.equal(next(5.01, project, "show").cueNo, "5.1");
assert.equal(next(11).reason, "cue-number");
assert.equal(next(13).reason, "cue-disarmed");
assert.equal(next(15), null);
assert.equal(next(0, muted).reason, "department-disarmed");
assert.equal(next(0, gone).reason, "department-missing");
for (const reason of [
  "cue-disarmed",
  "department-disarmed",
  "department-missing",
  "cue-number",
  "show-mode",
]) {
  for (const kind of DESK_GO_KINDS) {
    assert.match(deskGoSkipText(kind, { cueLabel: "X", reason }), /not sent/);
  }
}

// --- outcomes: a failure never reads as sent ---
const plan = (cueNo) => ({ cueLabel: cueNo, cueList: 1, cueNo });
const live = { ...armed, dryRun: false };
const ok = { plan: plan("1"), error: null };
const bad = { plan: plan("5.1"), error: "connect ECONNREFUSED" };
for (const kind of DESK_GO_KINDS) {
  assert.equal(describeDeskGo(kind, live, [ok]).kind, "sent");
  const dry = describeDeskGo(kind, armed, [ok]);
  assert.equal(dry.kind, "planned");
  assert.match(dry.text, /not sent/);
  const mixed = describeDeskGo(kind, live, [ok, bad]);
  assert.equal(mixed.kind, "failed");
  assert.match(mixed.text, /failed for cue 5\.1 \(1 of 2\).*ECONNREFUSED/);
  assert.doesNotMatch(mixed.text, /accepted|Sent/);
}
assert.match(describeDeskGo("hog", live, [ok]).text, /does not confirm delivery/);

// --- editing, save and load ---
const edited = updateDeskGoBinding(created, "hog", {
  host: " 10.0.0.9 ",
  cueList: 4,
  dryRun: false,
});
assert.equal(edited.deskGo.hog.host, "10.0.0.9");
assert.equal(edited.deskGo.hog.cueList, 4);
assert.deepEqual(edited.deskGo.avolites, created.deskGo.avolites);
const junk = updateDeskGoBinding(edited, "hog", {
  host: "",
  port: 99999,
  cueList: Number("abc"),
});
assert.deepEqual(junk.deskGo.hog, edited.deskGo.hog, "bad input keeps the last value");
assert.deepEqual(deserializeProject(serializeProject(edited)).project.deskGo, edited.deskGo);

const old = JSON.parse(serializeProject(created));
delete (old.project ?? old).deskGo;
const opened = deserializeProject(JSON.stringify(old)).project;
assert.deepEqual(opened.deskGo, created.deskGo, "older projects get safe defaults");
assert.equal(
  normalizeDeskGoBindings({ hog: { dryRun: "no" } }, view0.departments).hog.dryRun,
  true,
);

// --- exports do not depend on the Go binding ---
const withGo = { ...project, deskGo: edited.deskGo };
const withoutGo = { ...project, deskGo: undefined };
for (const fn of [exportHog, exportAvolites]) {
  assert.deepEqual(fn(withGo), fn(withoutGo));
}

console.log("test-desk-go: ok");
