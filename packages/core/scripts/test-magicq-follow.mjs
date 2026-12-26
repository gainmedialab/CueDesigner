/**
 * MagicQ C6: follow parsing, department-scoped matching, send outcomes, and
 * proof that follow leaves cue times and the MagicQ export alone.
 *   npm run test:magicq-follow
 */
import assert from "node:assert/strict";
import {
  MAGICQ_FOLLOW_WEB,
  applyMagicqFollow,
  createCue,
  createProject,
  decodeOscPacket,
  describeMagicqSend,
  deserializeProject,
  encodeOscMessage,
  exportMagicQ,
  magicqCueId,
  magicqCueRows,
  magicqFeedbackRequest,
  magicqRequestBlock,
  matchMagicqCue,
  normalizeMagicqBinding,
  parseMagicqFollowOsc,
  placeCue,
  projectViewForSong,
  resolveMagicqDepartment,
  serializeProject,
  setDepartmentOscArmed,
  updateMagicqBinding,
} from "../dist/index.js";

assert.equal(MAGICQ_FOLLOW_WEB, "Live MagicQ I/O needs the desktop app");

const created = createProject("MagicQ Follow Test");
const view0 = projectViewForSong(created);
const [pyro, lighting, audio] = view0.departments;
let cues = [];
for (const [id, dept, tAbs, cueNoDept, label] of [
  ["p1", pyro, 4, "1", "Flame"],
  ["l1", lighting, 5, "1", "Wash"],
  ["a1", audio, 6, "1", "Track"],
  ["l51", lighting, 10, "5.1", "Chorus"],
  ["p5", pyro, 11, "5.1", "Hit"],
  ["l5a", lighting, 12, "5A", "Odd"],
]) {
  cues = placeCue(
    cues,
    createCue({ id, tAbs, departmentId: dept.id, cueNoDept, label }),
  );
}
const project = { ...view0, cues };
const binding = created.magicqBinding;

/** Through real OSC bytes, as the desktop listener receives them. */
const receive = (address, args = []) => {
  const msg = decodeOscPacket(encodeOscMessage(address, args));
  return parseMagicqFollowOsc(msg.address, msg.args);
};
const f = (value) => [{ type: "f", value }];

// --- defaults ---
assert.deepEqual(binding, {
  host: "127.0.0.1",
  port: 8000,
  playback: 1,
  dryRun: true,
});
assert.equal(resolveMagicqDepartment(project.departments, binding)?.id, lighting.id);

// --- desk feedback: levels only ---
assert.deepEqual(receive("/pb/3", f(0.5)), { kind: "level", playback: 3, percent: 50 });
assert.equal(receive("/pb/1", f(256 / 255)).percent, 100);
assert.equal(receive("/pb/1", [{ type: "i", value: 40 }]).percent, 40);
assert.equal(receive("/pb/1"), null);
assert.equal(receive("/pb/0", f(1)), null);
assert.equal(receive("/pb/203", f(1)), null);
assert.equal(receive("/pb/1/flash", f(1)).kind, "flash");

// MagicQ's own command addresses are not reports.
assert.equal(receive("/pb/1/5.1"), null);
assert.equal(receive("/pb/1/go"), null);
assert.equal(receive("/eos/out/active/cue/1/1"), null);
assert.equal(receive("/cuedesigner/go"), null);

// --- cue macros ---
assert.deepEqual(receive("/cuedesigner/mq/1/5.1"), { kind: "cue", playback: 1, cueNo: "5.1" });
assert.equal(receive("/cuedesigner/mq/1/5.10").cueNo, "5.1");
assert.equal(receive("/cuedesigner/mq/1/5A"), null);
assert.equal(receive("/cuedesigner/mq/203/1"), null);
assert.equal(receive("/cuedesigner/mq/1"), null);
assert.equal(magicqCueId("05.00"), "5");
assert.equal(magicqCueId("5.125"), null);
assert.equal(magicqCueId(""), null);
assert.equal(magicqCueId("0"), null);

{
  const rows = magicqCueRows(project, binding);
  assert.deepEqual(
    rows.map((r) => [r.cueId, r.macro]),
    [
      ["l1", "K/cuedesigner/mq/1/1"],
      ["l51", "K/cuedesigner/mq/1/5.1"],
      ["l5a", null],
    ],
  );
  // Each listed macro parses back to its own cue.
  for (const r of rows.filter((x) => x.macro)) {
    assert.equal(receive(r.macro.slice(1)).cueNo, r.cueNo);
  }
}

// --- matching stays inside one department ---
const follow = (state, address, args, at = 1000) =>
  applyMagicqFollow(state, receive(address, args), at);
const matchFor = (b, state) => matchMagicqCue(state, b, magicqCueRows(project, b));
{
  const state = follow({}, "/cuedesigner/mq/1/1");
  assert.equal(matchFor(binding, state).row.cueId, "l1");
  assert.equal(matchFor({ ...binding, departmentId: pyro.id }, state).row.cueId, "p1");
  assert.equal(matchFor({ ...binding, departmentId: audio.id }, state).row.cueId, "a1");

  // Deleted department: no fallback to Lighting.
  const gone = { ...binding, departmentId: "deleted" };
  assert.equal(resolveMagicqDepartment(project.departments, gone), null);
  assert.equal(matchFor(gone, state).kind, "none");

  // A cue on another playback does not match.
  assert.equal(matchFor({ ...binding, playback: 2 }, state).kind, "none");

  // Duplicate numbers in one department are not guessed at.
  const dup = {
    ...project,
    cues: placeCue(
      cues,
      createCue({ id: "l1b", tAbs: 20, departmentId: lighting.id, cueNoDept: "1.0" }),
    ),
  };
  assert.deepEqual(matchMagicqCue(state, binding, magicqCueRows(dup, binding)), {
    kind: "ambiguous",
    count: 2,
  });
}

// --- state keeps cue and level apart ---
{
  let state = follow({}, "/pb/1", f(1), 1000);
  assert.equal(state[1].cueNo, null);
  assert.equal(matchFor(binding, state).kind, "none");
  state = follow(state, "/cuedesigner/mq/1/5.1", [], 2000);
  state = follow(state, "/pb/1", f(0), 3000);
  assert.deepEqual(state[1], {
    playback: 1,
    percent: 0,
    cueNo: "5.1",
    cueAt: 2000,
    lastAt: 3000,
  });
  assert.equal(follow(state, "/pb/1/flash", f(1), 4000), state);
}

// --- follow does not touch cues or the export ---
{
  const before = JSON.stringify(project);
  const csv = exportMagicQ(project)[0].content;
  const state = follow({}, "/cuedesigner/mq/1/5.1");
  assert.equal(matchFor(binding, state).row.cueId, "l51");
  assert.equal(JSON.stringify(project), before);
  assert.equal(exportMagicQ(project)[0].content, csv);
  assert.match(csv, /^#,Name,Start,End,Length,Color\n/);
  const moved = updateMagicqBinding(project, { playback: 7, departmentId: pyro.id });
  assert.equal(exportMagicQ(moved)[0].content, csv);
  assert.deepEqual(moved.cues, project.cues);
}

// --- the only send is the feedback request, and it reports its real result ---
assert.deepEqual(magicqFeedbackRequest(), { address: "/feedback/pb", args: [] });
assert.equal(magicqRequestBlock(project.departments, binding, "edit"), null);
assert.equal(magicqRequestBlock(project.departments, binding, "show"), null);
assert.match(
  magicqRequestBlock(
    setDepartmentOscArmed(project.departments, lighting.id, false),
    binding,
  ),
  /Lighting OSC is off/,
);
assert.match(describeMagicqSend({ kind: "dry-run" }, binding), /^Dry-run: .*not sent/);
assert.match(describeMagicqSend({ kind: "web" }, binding), /needs the desktop app.*not sent/);
assert.match(describeMagicqSend({ kind: "sent" }, binding), /^Sent .*does not confirm/);
{
  const failed = describeMagicqSend({ kind: "failed", error: "ECONNREFUSED" }, binding);
  assert.equal(failed, "Send failed: ECONNREFUSED");
  assert.doesNotMatch(failed, /Sent/);
}

// --- persist ---
{
  const saved = updateMagicqBinding(created, {
    host: "10.0.0.9",
    port: 8001,
    playback: 4,
    departmentId: lighting.id,
    dryRun: false,
  });
  const round = deserializeProject(serializeProject(saved)).project;
  assert.deepEqual(round.magicqBinding, saved.magicqBinding);
  const legacy = deserializeProject(
    serializeProject({ ...created, magicqBinding: undefined }),
  ).project;
  assert.equal(legacy.magicqBinding.dryRun, true);
  // Bad edits keep the current value instead of jumping to a default.
  assert.equal(updateMagicqBinding(saved, { port: NaN }).magicqBinding.port, 8001);
  assert.equal(updateMagicqBinding(saved, { host: " " }).magicqBinding.host, "10.0.0.9");
  assert.equal(normalizeMagicqBinding({ playback: 999 }).playback, 1);
}

console.log("test-magicq-follow: ok");
