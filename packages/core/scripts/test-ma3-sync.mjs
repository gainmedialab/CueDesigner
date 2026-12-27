/**
 * grandMA3 C1–C4: bind, Timecode-event plan, watcher parse, show-lock.
 *   npm run test:ma3-sync
 */
import assert from "node:assert/strict";
import {
  MA3_OSC_CMD_ADDRESS,
  MA3_SHOW_LOCK_BLOCKED,
  MA3_SYNC_WEB,
  MA3_WATCH_PATHS,
  OSC_PATHS,
  applyMa3WatchEventToCue,
  bindMa3Cues,
  canRewriteMa3Directory,
  createCue,
  createProject,
  defaultMa3Binding,
  deserializeProject,
  exportGrandMA3,
  isMa3SequenceReorderCommand,
  ma3CueNumber,
  ma3CommandToOscMessage,
  ma3WatcherLuaSource,
  normalizeMa3Binding,
  parseMa3WatchOsc,
  placeCue,
  planMa3TimecodeSync,
  projectViewForSong,
  resolveOscAddress,
  serializeProject,
  updateMa3Binding,
} from "../dist/index.js";

assert.equal(MA3_SYNC_WEB, "Live MA3 sync needs the desktop app");
assert.equal(MA3_OSC_CMD_ADDRESS, "/gma3/cmd");
assert.match(MA3_SHOW_LOCK_BLOCKED, /Show-lock/);

const created = createProject("MA3 Sync Test");
assert.equal(created.ma3Binding?.dryRun, true);
assert.equal(created.ma3Binding?.dataPoolName, "ShowCueDesigner");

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

const binding = defaultMa3Binding();

// --- C1 bind ---
{
  const rows = bindMa3Cues(project, binding);
  assert.equal(rows.length, 2);
  const light = rows.find((r) => r.cueId === "c-light");
  const pyroRow = rows.find((r) => r.cueId === "c-pyro");
  assert.ok(light && pyroRow);
  // Department order follows project.departments (seeded pyro then lighting).
  assert.equal(pyroRow.sequenceIndex, 1);
  assert.equal(light.sequenceIndex, 2);
  assert.equal(pyroRow.cueNo, "12");
  assert.equal(light.cueNo, "5.1");
  assert.equal(pyroRow.timecodeSlot, 1);
  assert.equal(light.timecodeSlot, 1);
  assert.equal(pyroRow.eventTimeSec, 3612.5);
  assert.equal(light.eventTimeSec, 3610);
  assert.match(light.label, /Wash/);
}

{
  const shifted = bindMa3Cues(project, {
    ...binding,
    sequencePoolStart: 10,
    timecodePoolSlot: 3,
  });
  assert.equal(shifted[0].sequenceIndex, 10);
  assert.equal(shifted[0].timecodeSlot, 3);
}

// --- export still scaffolds DataPool (unchanged path) ---
{
  const files = exportGrandMA3(project, {
    sequencePoolStart: 1,
    timecodePoolSlot: 1,
  });
  assert.equal(files[0].formatId, "grandma3");
  assert.match(files[0].content, /Store DataPool &quot;ShowCueDesigner&quot;/);
  assert.match(files[0].content, /Timecode 1/);
  assert.match(files[0].content, /Sequence 1 Cue 12/);
}

// --- C2 plan: create / move / label, no sequence reorder ---
{
  const first = planMa3TimecodeSync(project, binding);
  assert.equal(first.sequenceReorderCommands.length, 0);
  assert.ok(first.commands.length > 0);
  for (const c of first.commands) {
    assert.equal(isMa3SequenceReorderCommand(c.command), false);
    assert.doesNotMatch(c.command, /^Move Sequence/i);
    assert.doesNotMatch(c.command, /Delete DataPool/i);
  }
  assert.ok(first.commands.some((c) => /Store \d+/.test(c.command)));
  assert.ok(first.commands.some((c) => /"TIME"/.test(c.command)));
  assert.ok(first.commands.some((c) => /^Label \d+/.test(c.command)));
  assert.ok(
    first.commands.some((c) =>
      /Assign DataPool "ShowCueDesigner" Sequence \d+ Cue/.test(c.command),
    ),
  );

  const movedProject = {
    ...project,
    cues: project.cues.map((c) =>
      c.id === "c-light" ? { ...c, tAbs: 11, label: "Wash 2" } : c,
    ),
  };
  const second = planMa3TimecodeSync(movedProject, binding, first.bindings);
  assert.ok(second.commands.some((c) => c.op === "move" && c.cueId === "c-light"));
  assert.ok(
    second.commands.some(
      (c) => c.op === "label" && c.cueId === "c-light" && /Wash 2/.test(c.command),
    ),
  );
  assert.equal(
    second.commands.some((c) => isMa3SequenceReorderCommand(c.command)),
    false,
  );

  const osc = ma3CommandToOscMessage('Set 1 "TIME" "10.000"', binding);
  assert.equal(osc.address, "/gma3/cmd");
  assert.equal(osc.args[0]?.type, "s");
}

// --- only grandMA3 cue numbers are pushed ---
{
  for (const [raw, expected] of [
    ["5", "5"],
    ["5.10", "5.1"],
    ["0.001", "0.001"],
    ["9999.999", "9999.999"],
    ["5A", null],
    ["A5", null],
    ["5,1", null],
    ["10000", null],
    ["0", null],
    ["", null],
  ]) {
    assert.equal(ma3CueNumber(raw), expected, `ma3CueNumber(${raw})`);
  }

  const cue = (id, cueNoDept, tAbs) => ({
    ...createCue({ id, tAbs, departmentId: lighting.id, cueNoDept: "1", label: id }),
    cueNoDept,
  });
  const withMiddle = (cueNoDept) => ({
    ...project,
    cues: [cue("one", "1", 1), cue("odd", cueNoDept, 2), cue("six", "6", 3)],
  });
  const full = planMa3TimecodeSync(withMiddle("2"), binding).commands;
  // `A5` used to be pushed as cue 2, its position in the list.
  for (const cueNoDept of ["5A", "A5", "", "10000"]) {
    const odd = planMa3TimecodeSync(withMiddle(cueNoDept), binding);
    assert.equal(odd.bindings[1].cueNo, null);
    // The other cues keep their event slots, so they match the export macro.
    assert.deepEqual(
      odd.commands,
      full.filter((c) => c.cueId !== "odd"),
    );
    const only = planMa3TimecodeSync(
      { ...project, cues: [cue("odd", cueNoDept, 2)] },
      binding,
    );
    assert.deepEqual(only.commands, []);
    // Once renumbered, a cue that was never pushed is new to the desk.
    const fixed = planMa3TimecodeSync(withMiddle("2"), binding, odd.bindings);
    assert.ok(
      fixed.commands
        .filter((c) => c.cueId === "odd")
        .every((c) => c.op === "create"),
    );
  }

  // The export keeps the number as typed.
  assert.match(
    exportGrandMA3(withMiddle("5A"))[0].content,
    /Sequence 1 Cue 5A/,
  );
}

assert.equal(isMa3SequenceReorderCommand("Move Sequence 1 Cue 2 At 3"), true);
assert.equal(isMa3SequenceReorderCommand('Set 1 "TIME" "1.000"'), false);

// --- persist round-trip ---
{
  const withBind = updateMa3Binding(created, {
    host: "10.0.0.8",
    port: 8000,
    sequencePoolStart: 4,
    timecodePoolSlot: 2,
    dryRun: false,
  });
  const round = deserializeProject(serializeProject(withBind)).project;
  assert.equal(round.ma3Binding?.host, "10.0.0.8");
  assert.equal(round.ma3Binding?.sequencePoolStart, 4);
  assert.equal(round.ma3Binding?.timecodePoolSlot, 2);
  assert.equal(round.ma3Binding?.dryRun, false);
  const legacy = deserializeProject(
    serializeProject({ ...created, ma3Binding: undefined }),
  ).project;
  assert.equal(legacy.ma3Binding?.dataPoolName, "ShowCueDesigner");
}

assert.equal(normalizeMa3Binding({ port: 0 }).port, 8000);

// --- C3 watcher parse + apply ---
{
  assert.deepEqual(resolveOscAddress(OSC_PATHS.ma3WatchCurrent), {
    type: "ma3WatchCurrent",
  });
  assert.deepEqual(resolveOscAddress(OSC_PATHS.ma3WatchEvent), {
    type: "ma3WatchEvent",
  });
  const current = parseMa3WatchOsc(MA3_WATCH_PATHS.current, [
    { type: "s", value: "Lighting" },
    { type: "s", value: "5.1" },
    { type: "s", value: "Wash" },
  ]);
  assert.deepEqual(current, {
    kind: "current",
    sequence: "Lighting",
    cueNo: "5.1",
    label: "Wash",
  });
  const event = parseMa3WatchOsc(MA3_WATCH_PATHS.event, [
    { type: "s", value: "c-light" },
    { type: "f", value: 3611 },
    { type: "s", value: "Wash desk" },
  ]);
  assert.equal(event?.kind, "event");
  const cue = project.cues.find((c) => c.id === "c-light");
  assert.ok(cue && event && event.kind === "event");
  const locked = applyMa3WatchEventToCue(cue, event, {
    showLocked: true,
    showTcOffsetSec: 3600,
  });
  assert.equal(locked, null);
  const unlocked = applyMa3WatchEventToCue(cue, event, {
    showLocked: false,
    showTcOffsetSec: 3600,
  });
  assert.ok(unlocked);
  assert.equal(unlocked.tAbs, 11);
  assert.equal(unlocked.label, "Wash desk");
}

{
  const lua = ma3WatcherLuaSource({ listenPort: 9000 });
  assert.match(lua, /ShowCueDesigner grandMA3 watcher/);
  assert.match(lua, /\/cuedesigner\/ma3\/watch\/current/);
  assert.match(lua, /uncertified/);
}

// --- C4 show-lock ---
assert.equal(canRewriteMa3Directory(true), false);
assert.equal(canRewriteMa3Directory(false), true);

console.log("test-ma3-sync: ok");
