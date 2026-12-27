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
  deleteDepartment,
  describeOscSend,
  deserializeProject,
  eosCueFireAddress,
  eosCueFireMessage,
  eosCueLabelMessage,
  eosCueNotesMessage,
  eosCueNumber,
  eosFireSkipReason,
  eosSharedCueNumbers,
  exportEosAscii,
  isEosUnsafePushMessage,
  matchEosFollowToBinding,
  mergeOscSendReports,
  normalizeEosBinding,
  parseEosFollowOsc,
  placeCue,
  planEosCuePush,
  planEosFiresForCrossing,
  projectViewForSong,
  resolveEosDepartment,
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
const [pyro, lighting, audio] = view0.departments;
assert.ok(pyro && lighting && audio);
assert.equal(created.eosBinding?.departmentId, lighting.id);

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

// --- bind covers Lighting only by default ---
{
  const rows = bindEosCues(project, binding);
  assert.deepEqual(rows.map((r) => r.cueId), ["c-light"]);
  const light = rows[0];
  assert.equal(light.cueNo, "5.1");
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
  assert.equal(plan.commands.length, 2);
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

// --- the same cue number in several departments stays separate ---
{
  const cueIn = (id, departmentId, tAbs = 20) =>
    createCue({ id, tAbs, departmentId, cueNoDept: "1", label: id, note: id });
  const shared = {
    ...project,
    cues: [
      cueIn("pyro-1", pyro.id),
      cueIn("light-1", lighting.id),
      cueIn("audio-1", audio.id),
    ],
  };
  const cueIds = (b) => ({
    fired: planEosFiresForCrossing(shared, 19, 21, b).fires.map((f) => f.cueId),
    pushed: [...new Set(planEosCuePush(shared, b).commands.map((c) => c.cueId))],
    followed: matchEosFollowToBinding(
      parseEosFollowOsc("/eos/out/active/cue/1/1"),
      bindEosCues(shared, b),
    )?.cueId,
  });
  const on = { ...binding, fireEnabled: true };
  for (const [b, id] of [
    [on, "light-1"],
    [{ ...on, departmentId: audio.id }, "audio-1"],
  ]) {
    assert.deepEqual(cueIds(b), { fired: [id], pushed: [id], followed: id });
  }

  // A deleted department asks for a new one, even if another looks like lighting.
  const deleted = {
    ...shared,
    departments: [
      ...deleteDepartment(shared.departments, lighting.id),
      { id: "lx", name: "LX Floor", color: "#fff" },
    ],
  };
  const pinned = { ...on, departmentId: created.eosBinding.departmentId };
  assert.equal(resolveEosDepartment(deleted.departments, pinned), null);
  assert.deepEqual(bindEosCues(deleted, pinned), []);
  assert.equal(planEosCuePush(deleted, pinned).commands.length, 0);
  const cross = planEosFiresForCrossing(deleted, 19, 21, pinned);
  assert.equal(cross.fires.length, 0);
  assert.deepEqual(cross.skips.map((s) => s.reason), ["department-missing"]);
  assert.equal(
    planEosFiresForCrossing(deleted, 30, 31, pinned).skips.length,
    0,
  );

  // The export still writes every department.
  const file = exportEosAscii(shared)[0].content;
  assert.equal(file.match(/^\s*Cue 1\b/gm)?.length, 3);
}

// --- only plain Eos cue numbers reach the desk ---
{
  for (const [raw, expected] of [
    ["5", "5"],
    [" 5.1 ", "5.1"],
    ["5.10", "5.1"],
    ["05.100", "5.1"],
    ["0.5", "0.5"],
    ["9999.999", "9999.999"],
    ["5A", null],
    ["A5", null],
    ["5,1", null],
    ["-5", null],
    ["5.1.2", null],
    ["5.1234", null],
    ["10000", null],
    ["0", null],
    ["", null],
  ]) {
    assert.equal(eosCueNumber(raw), expected, `eosCueNumber(${raw})`);
  }
  assert.equal(eosCueFireAddress(1, "5A"), null);
  assert.equal(eosCueFireMessage(1, "5A"), null);
  assert.equal(eosCueLabelMessage(1, "5A", "x"), null);
  assert.equal(eosCueNotesMessage(1, "5A", "x"), null);

  // `A5` used to take its position in the list, which is another cue's number.
  for (const cueNoDept of ["5A", "A5", ""]) {
    const cue = createCue({
      id: "odd",
      tAbs: 20,
      departmentId: lighting.id,
      cueNoDept: "1",
      label: "Odd",
      note: "n",
    });
    const odd = { ...project, cues: [{ ...cue, cueNoDept }] };
    const on = { ...binding, fireEnabled: true };
    assert.equal(bindEosCues(odd, on)[0].cueNo, null);
    assert.equal(planEosCuePush(odd, on).commands.length, 0);
    const cross = planEosFiresForCrossing(odd, 19, 21, on);
    assert.equal(cross.fires.length, 0);
    assert.equal(cross.skips[0]?.reason, "cue-number");
    assert.equal(
      eosFireSkipReason(odd.cues[0], on, odd.departments),
      "cue-number",
    );
  }
}

// --- shared numbers in the department are reported, and still sent ---
{
  const cue = (id, cueNoDept, tAbs, departmentId = lighting.id) => ({
    ...createCue({ id, tAbs, departmentId, cueNoDept: "1", label: id }),
    cueNoDept,
  });
  const twins = {
    ...project,
    cues: [
      cue("a", "5.1", 1),
      cue("b", "7", 2),
      cue("c", "5.10", 3),
      cue("bad1", "5A", 4),
      cue("bad2", "5A", 5),
      cue("other-dept", "7", 6, pyro.id),
    ],
  };
  const on = { ...binding, fireEnabled: true };
  assert.deepEqual(
    eosSharedCueNumbers(bindEosCues(twins, on)).map((s) => [
      s.cueNo,
      s.rows.map((r) => r.cueId),
    ]),
    [["5.1", ["a", "c"]]],
  );
  assert.deepEqual(eosSharedCueNumbers(bindEosCues(project, on)), []);
  assert.deepEqual(
    planEosFiresForCrossing(twins, 0, 10, on).fires.map((f) => [
      f.cueId,
      f.message.address,
    ]),
    [
      ["a", "/eos/cue/1/5.1/fire"],
      ["b", "/eos/cue/1/7/fire"],
      ["c", "/eos/cue/1/5.1/fire"],
    ],
  );
  assert.deepEqual(
    planEosCuePush(twins, on).commands.map((c) => c.cueId),
    ["a", "b", "c"],
  );
}

// --- active-cue text: the duration and percent are not part of the label ---
for (const [text, cueNo, label] of [
  ["1/1 Label 5.00 100%", "1", "Label"],
  ["1/1 Label 5.0", "1", "Label"],
  ["1/21 Add CS and Apron 3.0 100%", "21", "Add CS and Apron"],
  ["1/2 Scene 2 5.00 40%", "2", "Scene 2"],
  ["1/2 Scene 2", "2", "Scene 2"],
  ["1/2 Fade 1:05.00 40%", "2", "Fade"],
  ["1/2 Take 1.5 3.0 40%", "2", "Take 1.5"],
  ["1/3 5.00 100%", "3", ""],
  ["1/3", "3", ""],
]) {
  const got = parseEosFollowOsc("/eos/out/active/cue/text", [
    { type: "s", value: text },
  ]);
  assert.equal(got?.cueNo, cueNo, text);
  assert.equal(got?.label, label, text);
}
assert.equal(
  parseEosFollowOsc("/eos/out/active/cue/text", [
    { type: "s", value: "1/5A Wash 5.00 100%" },
  ]),
  null,
);

// --- a failed send never reads as sent ---
{
  const live = { host: "10.0.0.9", port: 8000, dryRun: false };
  const copy = { action: "Eos fire", planned: "Dry-run", sent: "Fired" };
  const ok = { attempted: 1, failures: [] };
  const bad = {
    attempted: 1,
    failures: [{ address: "/eos/cue/1/1/fire", error: "EHOSTUNREACH" }],
  };
  assert.deepEqual(describeOscSend(ok, live, copy), {
    kind: "sent",
    text: "Fired",
  });
  assert.deepEqual(describeOscSend(ok, { ...live, dryRun: true }, copy), {
    kind: "planned",
    text: "Dry-run",
  });
  assert.deepEqual(describeOscSend(bad, live, copy), {
    kind: "failed",
    text: "Eos fire failed: /eos/cue/1/1/fire not sent to 10.0.0.9:8000. EHOSTUNREACH",
  });
  for (const reports of [
    [bad, ok],
    [ok, bad],
  ]) {
    const mixed = describeOscSend(mergeOscSendReports(reports), live, copy);
    assert.equal(mixed.kind, "failed");
    assert.match(mixed.text, /1 of 2 messages not sent/);
  }
}

// --- persist round-trip ---
{
  const withBind = updateEosBinding(created, {
    host: "10.0.0.9",
    port: 8000,
    cueList: 2,
    dryRun: false,
    fireEnabled: true,
    departmentId: audio.id,
  });
  const round = deserializeProject(serializeProject(withBind)).project;
  assert.equal(round.eosBinding?.host, "10.0.0.9");
  assert.equal(round.eosBinding?.cueList, 2);
  assert.equal(round.eosBinding?.dryRun, false);
  assert.equal(round.eosBinding?.fireEnabled, true);
  assert.equal(round.eosBinding?.departmentId, audio.id);
  const legacy = deserializeProject(
    serializeProject({ ...created, eosBinding: undefined }),
  ).project;
  assert.equal(legacy.eosBinding?.dryRun, true);
  assert.equal(legacy.eosBinding?.cueList, 1);
  assert.equal(legacy.eosBinding?.departmentId, lighting.id);

  // A deleted department stays unresolved after save and reopen.
  const orphan = deserializeProject(
    serializeProject({
      ...created,
      departments: deleteDepartment(created.departments, lighting.id),
    }),
  ).project;
  assert.equal(
    resolveEosDepartment(orphan.departments, orphan.eosBinding),
    null,
  );
}

assert.equal(normalizeEosBinding({ port: 0 }).port, 8000);
assert.equal(canRewriteEosDirectory(true), false);
assert.equal(canRewriteEosDirectory(false), true);

console.log("test-eos-sync: ok");
