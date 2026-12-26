/**
 * Eos C5: bind, fire, follow parse, limited label push, show-lock.
 *   npm run test:eos-sync
 */
import assert from "node:assert/strict";
import {
  EOS_OSC_DEFAULT_PORT,
  EOS_PUSH_SCOPE,
  EOS_SHOW_LOCK_BLOCKED,
  EOS_SYNC_WEB,
  bindEosCues,
  canRewriteEosDirectory,
  createCue,
  createProject,
  defaultEosBinding,
  deserializeProject,
  eosCueFireAddress,
  eosCueFireMessage,
  eosCueLabelMessage,
  exportEosAscii,
  isEosUnsafePushMessage,
  matchEosFollowToBinding,
  normalizeEosBinding,
  parseEosFollowOsc,
  placeCue,
  planEosCuePush,
  planEosFiresForCrossing,
  projectViewForSong,
  serializeProject,
  updateEosBinding,
} from "../dist/index.js";

assert.equal(EOS_SYNC_WEB, "Live Eos send needs the desktop app");
assert.equal(EOS_OSC_DEFAULT_PORT, 8000);
assert.match(EOS_SHOW_LOCK_BLOCKED, /Show-lock/);
assert.match(EOS_PUSH_SCOPE, /does not Record looks/);
assert.match(EOS_PUSH_SCOPE, /USITT ASCII/);

const created = createProject("Eos Sync Test");
assert.equal(created.eosBinding?.dryRun, true);
assert.equal(created.eosBinding?.fireEnabled, false);
assert.equal(created.eosBinding?.cueList, 1);
assert.equal(created.eosBinding?.port, 8000);

const view0 = projectViewForSong(created);
const [pyro, lighting] = view0.departments;
assert.ok(pyro && lighting);

let cues = [];
cues = placeCue(
  cues,
  createCue({
    id: "c-light",
    tAbs: 10,
    departmentId: lighting.id,
    cueNoDept: "5.1",
    label: "Wash",
    note: "House in",
    fadeSec: 3,
  }),
);
cues = placeCue(
  cues,
  createCue({
    id: "c-pyro",
    tAbs: 12.5,
    departmentId: pyro.id,
    cueNoDept: "12",
    label: "Hit",
  }),
);

const project = {
  ...view0,
  cues,
  settings: {
    ...view0.settings,
    fps: "25",
    showTcOffsetSec: 3600,
  },
};

const binding = defaultEosBinding();

// --- bind matches Eos export cue numbers ---
{
  const rows = bindEosCues(project, binding);
  assert.equal(rows.length, 2);
  const light = rows.find((r) => r.cueId === "c-light");
  const pyroRow = rows.find((r) => r.cueId === "c-pyro");
  assert.ok(light && pyroRow);
  assert.equal(light.cueNo, "5.1");
  assert.equal(pyroRow.cueNo, "12");
  assert.equal(light.cueList, 1);
  assert.equal(light.eventTimeSec, 3610);
  assert.match(light.label, /Wash/);
  assert.equal(light.note, "House in");

  const listed = bindEosCues(project, { ...binding, cueList: 3 });
  assert.equal(listed[0].cueList, 3);
}

{
  const file = exportEosAscii(project)[0];
  assert.equal(file.formatId, "eos");
  assert.match(file.content, /Cue 5\.1/);
  assert.match(file.content, /Cue 12/);
}

assert.equal(eosCueFireAddress(1, "5.1"), "/eos/cue/1/5.1/fire");
assert.equal(eosCueFireMessage(1, "12").address, "/eos/cue/1/12/fire");
assert.equal(
  eosCueLabelMessage(1, "5.1", 'Wash "A"').args[0]?.type,
  "s",
);

// --- limited push: labels + notes, no Record / looks / Time ---
{
  const plan = planEosCuePush(project, binding);
  assert.equal(plan.unsafeCommands.length, 0);
  assert.equal(plan.commands.length, 3);
  assert.ok(
    plan.commands.some(
      (c) =>
        c.op === "label" &&
        c.cueId === "c-light" &&
        c.message.address === "/eos/set/cue/1/5.1/label",
    ),
  );
  assert.ok(
    plan.commands.some(
      (c) =>
        c.op === "notes" &&
        c.message.address === "/eos/set/cue/1/5.1/notes",
    ),
  );
  assert.ok(
    plan.commands.some(
      (c) =>
        c.op === "label" &&
        c.message.address === "/eos/set/cue/1/12/label",
    ),
  );
  for (const c of plan.commands) {
    assert.equal(isEosUnsafePushMessage(c.message), false);
    assert.doesNotMatch(c.message.address, /\/eos\/cmd/);
    assert.doesNotMatch(c.message.address, /record/i);
  }
}

assert.equal(
  isEosUnsafePushMessage({
    address: "/eos/cmd",
    args: [{ type: "s", value: "Record Cue 1#" }],
  }),
  true,
);
assert.equal(
  isEosUnsafePushMessage({
    address: "/eos/set/cue/1/1/label",
    args: [{ type: "s", value: "Wash" }],
  }),
  false,
);

// --- fire on crossing, arm gates, fireEnabled ---
{
  const off = planEosFiresForCrossing(project, 9, 11, binding, "edit");
  assert.equal(off.fires.length, 0);

  const on = { ...binding, fireEnabled: true };
  const hit = planEosFiresForCrossing(project, 9, 11, on, "edit");
  assert.equal(hit.fires.length, 1);
  assert.equal(hit.fires[0].message.address, "/eos/cue/1/5.1/fire");

  const show = planEosFiresForCrossing(project, 9, 11, on, "show");
  assert.equal(show.fires.length, 1);

  const disarmedCue = {
    ...project,
    cues: project.cues.map((c) =>
      c.id === "c-light"
        ? { ...c, osc: { actionId: "a", armed: false } }
        : c,
    ),
  };
  const skipCue = planEosFiresForCrossing(disarmedCue, 9, 11, on, "edit");
  assert.equal(skipCue.fires.length, 0);
  assert.equal(skipCue.skips[0]?.reason, "cue-disarmed");

  const deptOff = {
    ...project,
    departments: project.departments.map((d) =>
      d.id === lighting.id ? { ...d, oscArmed: false } : d,
    ),
  };
  const skipDept = planEosFiresForCrossing(deptOff, 9, 11, on, "edit");
  assert.equal(skipDept.fires.length, 0);
  assert.equal(skipDept.skips[0]?.reason, "department-disarmed");
}

// --- follow parse (display only) ---
{
  const active = parseEosFollowOsc("/eos/out/active/cue/1/5.1", [
    { type: "f", value: 0.5 },
  ]);
  assert.equal(active?.cueNo, "5.1");
  assert.equal(active?.cueList, 1);
  assert.equal(active?.percent, 0.5);
  const text = parseEosFollowOsc("/eos/out/active/cue/text", [
    { type: "s", value: "1/5.1 Wash 3.0" },
  ]);
  assert.equal(text?.cueNo, "5.1");
  assert.match(text?.label ?? "", /Wash/);
  const fire = parseEosFollowOsc("/eos/out/event/cue/1/12/fire", [
    { type: "s", value: "Hit" },
  ]);
  assert.equal(fire?.source, "event-fire");
  const rows = bindEosCues(project, binding);
  assert.equal(matchEosFollowToBinding(active, rows)?.cueId, "c-light");
  assert.equal(parseEosFollowOsc("/eos/key/go_0"), null);
}

// --- persist round-trip ---
{
  const withBind = updateEosBinding(created, {
    host: "10.0.0.9",
    port: 8000,
    cueList: 2,
    dryRun: false,
    fireEnabled: true,
  });
  const round = deserializeProject(serializeProject(withBind)).project;
  assert.equal(round.eosBinding?.host, "10.0.0.9");
  assert.equal(round.eosBinding?.cueList, 2);
  assert.equal(round.eosBinding?.dryRun, false);
  assert.equal(round.eosBinding?.fireEnabled, true);
  const legacy = deserializeProject(
    serializeProject({ ...created, eosBinding: undefined }),
  ).project;
  assert.equal(legacy.eosBinding?.dryRun, true);
  assert.equal(legacy.eosBinding?.cueList, 1);
}

assert.equal(normalizeEosBinding({ port: 0 }).port, 8000);
assert.equal(canRewriteEosDirectory(true), false);
assert.equal(canRewriteEosDirectory(false), true);

console.log("test-eos-sync: ok");
