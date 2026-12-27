/**
 * D4 raw UDP / TCP library actions: encoding, targets, fire plans, arm gates.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-raw-library.mjs
 */
import assert from "node:assert/strict";
import {
  createProject,
  createRawAction,
  cueOscBindingKind,
  describeRawSend,
  deserializeOscLibraryPack,
  deserializeProject,
  detachCueOsc,
  EMPTY_OSC_LIBRARY,
  encodeRawPayload,
  formatRawActionPreview,
  isRawHost,
  linkCueOsc,
  listLibraryOscSkipsForCrossing,
  normalizeRawTarget,
  planLibraryDmxFiresForCrossing,
  planLibraryMidiFiresForCrossing,
  planLibraryOscFiresForCrossing,
  planLibraryRawFiresForCrossing,
  RAW_MAX_BYTES,
  serializeOscLibraryPack,
  serializeProject,
  summarizeCueOsc,
  updateRawTargets,
  upsertOscAction,
} from "../dist/index.js";

const EMPTY = EMPTY_OSC_LIBRARY(() => "lib");
const text = (data, lineEnding = "none") => ({ format: "text", data, lineEnding });
const hex = (data) => ({ format: "hex", data, lineEnding: "none" });
const bytes = (payload) => {
  const r = encodeRawPayload(payload);
  assert.ok(r.ok, r.error);
  return [...r.bytes];
};

// Text goes out exactly as typed; only the chosen line ending is added.
assert.deepEqual(bytes(text("GO", "crlf")), [0x47, 0x4f, 0x0d, 0x0a]);
assert.deepEqual(bytes(text(" a ")), [0x20, 0x61, 0x20]);
assert.deepEqual(bytes(text("\\r")), [0x5c, 0x72]);
assert.deepEqual(bytes(text("é", "cr")), [0xc3, 0xa9, 0x0d]);
assert.deepEqual(bytes(text("", "lf")), [0x0a]);

// Hex accepts common spellings and refuses anything ambiguous.
assert.deepEqual(bytes(hex("02 4F,0x0d ff00")), [0x02, 0x4f, 0x0d, 0xff, 0x00]);
for (const bad of ["2 4F", "024", "GG", "0x", "02-4F"]) {
  assert.equal(encodeRawPayload(hex(bad)).ok, false, bad);
}
assert.equal(encodeRawPayload(hex(" ")).ok, false);
assert.equal(encodeRawPayload(text("")).ok, false);
assert.equal(encodeRawPayload(text("x".repeat(RAW_MAX_BYTES))).ok, true);
assert.equal(encodeRawPayload(text("x".repeat(RAW_MAX_BYTES), "cr")).ok, false);
assert.equal(formatRawActionPreview(text("GO", "cr")), '"GO" · 47 4F 0D (3 bytes)');

for (const host of ["10.0.0.5", "projector.local", "a-b"]) assert.ok(isRawHost(host));
for (const host of ["", "10.0.0", "300.1.1.1", "http://x", "a:1", "a b", "-a", "::1"]) {
  assert.equal(isRawHost(host), false, host);
}

// A damaged address cannot send live to a default one.
const live = { id: "t", name: "Relay", transport: "tcp", host: "10.0.0.5", port: 23, dryRun: false };
assert.deepEqual(normalizeRawTarget(live), live);
for (const broken of [{ host: "bad host" }, { port: 0 }, { port: "23" }, { transport: "sctp" }, { dryRun: undefined }]) {
  assert.equal(normalizeRawTarget({ ...live, ...broken }).dryRun, true);
}

// Library file round trip.
const action = createRawAction({ id: "raw-1", name: "Screen down", raw: text("DOWN", "cr") });
const library = upsertOscAction(EMPTY, action);
assert.deepEqual(deserializeOscLibraryPack(serializeOscLibraryPack(library)).actions[0], action);

// Project round trip, including a cue link; the default follows removals.
const other = { ...live, id: "t2", name: "Other", transport: "udp" };
let project = updateRawTargets(createProject("Raw"), [live, other]);
assert.equal(project.defaultRawTargetId, "t");
project = deserializeProject(serializeProject(project)).project;
assert.deepEqual(project.rawTargets, [live, other]);
assert.equal(project.defaultRawTargetId, "t");
assert.equal(updateRawTargets(project, [other]).defaultRawTargetId, "t2");
assert.equal(updateRawTargets(project, []).defaultRawTargetId, undefined);
assert.deepEqual(createProject("New").rawTargets, []);

// Fire plans.
const departments = [
  { id: "dept", name: "Video", color: "#fff", order: 0 },
  { id: "off", name: "Off", color: "#fff", order: 1, oscArmed: false },
];
const cue = (over = {}, osc = {}) => ({
  id: "c1",
  label: "V1",
  tAbs: 1,
  departmentId: "dept",
  osc: { ...linkCueOsc({ actionId: "raw-1", targetId: "t" }), ...osc },
  ...over,
});
const plan = (cues, targets = [live, other], def = "t2", mode = "edit", lib = library) =>
  planLibraryRawFiresForCrossing(cues, 0, 2, lib, targets, def, departments, mode);

const [hit] = plan([cue()]);
assert.ok(hit.ok);
assert.equal(hit.target.id, "t");
assert.deepEqual([...hit.bytes], [0x44, 0x4f, 0x57, 0x4e, 0x0d]);
assert.equal(plan([cue({}, { targetId: undefined })])[0].target.id, "t2");

// A raw cue never leaks into the other protocols.
assert.equal(planLibraryOscFiresForCrossing([cue()], 0, 2, library, []).length, 0);
assert.equal(planLibraryMidiFiresForCrossing([cue()], 0, 2, library, []).length, 0);
assert.equal(planLibraryDmxFiresForCrossing([cue()], 0, 2, library, {}).length, 0);

// Gates: per cue, per department. Show Mode still fires armed cues.
assert.equal(plan([cue({}, { armed: false })]).length, 0);
assert.equal(plan([cue({ departmentId: "off" })]).length, 0);
assert.equal(listLibraryOscSkipsForCrossing([cue({ departmentId: "off" })], 0, 2, departments).length, 1);
assert.equal(plan([cue()], undefined, undefined, "show").length, 1);
assert.equal(planLibraryRawFiresForCrossing([cue()], 2, 0, library, [live]).length, 0);
assert.equal(planLibraryRawFiresForCrossing([cue()], 1, 2, library, [live]).length, 0);

// A removed target fails out loud instead of using another device.
const [removed] = plan([cue()], [other]);
assert.equal(removed.ok, false);
assert.match(describeRawSend(removed, { kind: "web" }).text, /target was removed.*Nothing was sent/);
assert.equal(describeRawSend(removed, { kind: "dry-run" }).kind, "failed");
const badLibrary = upsertOscAction(EMPTY, { ...action, raw: hex("0") });
assert.equal(plan([cue()], undefined, undefined, "edit", badLibrary)[0].ok, false);

// Break link keeps the bytes and the target.
const detached = detachCueOsc(cue().osc, library);
assert.equal(cueOscBindingKind(detached, EMPTY), "raw");
assert.match(summarizeCueOsc(detached, EMPTY), /^Raw · Screen down/);
const [frozen] = plan([cue({}, detached)], undefined, undefined, "edit", EMPTY);
assert.deepEqual([...frozen.bytes], [...hit.bytes]);
assert.equal(frozen.target.id, "t");

// Only a confirmed hand-off reads as sent.
const kind = (outcome) => describeRawSend(hit, outcome).kind;
assert.equal(kind({ kind: "web" }), "planned");
assert.equal(kind({ kind: "dry-run" }), "planned");
assert.equal(kind({ kind: "done", error: "refused" }), "failed");
assert.equal(kind({ kind: "done", error: null }), "sent");

console.log("test-raw-library: ok");
