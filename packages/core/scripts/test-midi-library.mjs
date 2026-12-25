/**
 * D1 MIDI / MSC library actions, encode, fire plans, arm gates.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-midi-library.mjs
 */
import assert from "node:assert/strict";
import {
  createMidiAction,
  createMidiTarget,
  createOscAction,
  createOscTarget,
  createProject,
  cueOscBindingKind,
  deserializeOscLibraryPack,
  deserializeProject,
  detachCueOsc,
  EMPTY_OSC_LIBRARY,
  encodeMidiActionBytes,
  formatMidiActionPreview,
  linkCueOsc,
  listLibraryOscSkipsForCrossing,
  MSC_CMD_GO,
  MSC_CMD_LOAD,
  normalizeMidiActionPayload,
  normalizeOscLibrary,
  planLibraryMidiFiresForCrossing,
  planLibraryOscFiresForCrossing,
  resolveCueMidiAction,
  resolveCueOscAction,
  resolveMidiOutputPort,
  serializeOscLibraryPack,
  serializeProject,
  setDepartmentOscArmed,
  summarizeCueOsc,
  updateMidiTargets,
  upsertOscAction,
} from "../dist/index.js";

{
  const noteOn = encodeMidiActionBytes({
    message: "noteOn",
    channel: 1,
    note: 60,
    velocity: 127,
  });
  assert.deepEqual(noteOn, [0x90, 60, 127]);

  const noteOff = encodeMidiActionBytes({
    message: "noteOff",
    channel: 2,
    note: 64,
    velocity: 0,
  });
  assert.deepEqual(noteOff, [0x81, 64, 0]);

  const cc = encodeMidiActionBytes({
    message: "controlChange",
    channel: 16,
    controller: 7,
    value: 100,
  });
  assert.deepEqual(cc, [0xbf, 7, 100]);

  const pc = encodeMidiActionBytes({
    message: "programChange",
    channel: 3,
    program: 12,
  });
  assert.deepEqual(pc, [0xc2, 12]);

  const generic = encodeMidiActionBytes({
    message: "channel",
    channel: 1,
    status: 0xe0,
    data1: 0,
    data2: 64,
  });
  assert.deepEqual(generic, [0xe0, 0, 64]);
}

{
  const go = encodeMidiActionBytes({
    message: "mscGo",
    channel: 1,
    deviceId: 0x7f,
    commandFormat: 0x01,
    cueNumber: "1.5",
  });
  assert.equal(go[0], 0xf0);
  assert.equal(go[1], 0x7f);
  assert.equal(go[2], 0x7f);
  assert.equal(go[3], 0x02);
  assert.equal(go[4], 0x01);
  assert.equal(go[5], MSC_CMD_GO);
  assert.deepEqual(go.slice(6, -1), [0x31, 0x2e, 0x35]);
  assert.equal(go[go.length - 1], 0xf7);

  const load = encodeMidiActionBytes({
    message: "mscLoad",
    channel: 1,
    deviceId: 1,
    commandFormat: 0x7f,
    cueNumber: "10",
    cueList: "2",
  });
  assert.equal(load[5], MSC_CMD_LOAD);
  assert.deepEqual(load.slice(6, -1), [0x31, 0x30, 0x00, 0x32]);
}

{
  const clamped = normalizeMidiActionPayload({
    message: "noteOn",
    channel: 99,
    note: 200,
    velocity: -4,
  });
  assert.equal(clamped.channel, 16);
  assert.equal(clamped.note, 127);
  assert.equal(clamped.velocity, 0);
}

{
  let lib = EMPTY_OSC_LIBRARY(() => "lib");
  const midi = createMidiAction({
    id: "msc_go",
    name: "LX Go",
    midi: { message: "mscGo", channel: 1, cueNumber: "5" },
  });
  assert.equal(midi.kind, "midi");
  lib = upsertOscAction(lib, midi);
  lib = upsertOscAction(
    lib,
    createOscAction({ id: "osc_go", name: "OSC Go", address: "/go" }),
  );
  const round = deserializeOscLibraryPack(serializeOscLibraryPack(lib));
  assert.equal(round.actions.length, 2);
  const restored = round.actions.find((a) => a.id === "msc_go");
  assert.equal(restored.kind, "midi");
  assert.equal(restored.midi.message, "mscGo");
  assert.equal(restored.midi.cueNumber, "5");
  const osc = round.actions.find((a) => a.id === "osc_go");
  assert.equal(osc.kind, undefined);
  assert.equal(osc.address, "/go");
}

{
  let lib = EMPTY_OSC_LIBRARY(() => "lib");
  lib = upsertOscAction(
    lib,
    createMidiAction({
      id: "cc7",
      name: "Fader",
      midi: { message: "controlChange", channel: 1, controller: 7, value: 64 },
    }),
  );
  const linked = linkCueOsc({ actionId: "cc7", targetId: "midi1" });
  assert.equal(cueOscBindingKind(linked, lib), "midi");
  assert.equal(resolveCueOscAction(linked, lib), null);
  const resolved = resolveCueMidiAction(linked, lib);
  assert.ok(resolved);
  assert.equal(resolved.linked, true);
  assert.deepEqual(resolved.bytes, [0xb0, 7, 64]);
  assert.match(summarizeCueOsc(linked, lib), /MIDI/);

  const detached = detachCueOsc(linked, lib);
  assert.equal(detached.detached.kind, "midi");
  lib = upsertOscAction(
    lib,
    createMidiAction({
      id: "cc7",
      name: "Fader edited",
      midi: { message: "controlChange", channel: 1, controller: 7, value: 0 },
    }),
  );
  const after = resolveCueMidiAction(detached, lib);
  assert.equal(after.linked, false);
  assert.deepEqual(after.bytes, [0xb0, 7, 64]);
}

{
  const project = createProject("MIDI Show");
  const lx = project.departments[1];
  const au = project.departments[2];
  let lib = EMPTY_OSC_LIBRARY(() => "lib");
  lib = upsertOscAction(
    lib,
    createMidiAction({
      id: "go",
      name: "MSC Go",
      midi: { message: "mscGo", channel: 1, cueNumber: "1" },
    }),
  );
  lib = upsertOscAction(
    lib,
    createOscAction({ id: "osc", name: "OSC", address: "/go" }),
  );
  const midiTargets = [
    createMidiTarget({
      id: "desk",
      name: "Desk",
      portId: "out-1",
      portName: "IAC Bus 1",
      dryRun: true,
    }),
  ];
  const oscTargets = [
    createOscTarget({
      id: "udp",
      name: "UDP",
      host: "127.0.0.1",
      port: 9001,
      dryRun: true,
    }),
  ];
  const cues = [
    {
      id: "c_lx",
      tAbs: 5,
      departmentId: lx.id,
      cueNoDept: "1",
      ordinalGlobal: 1,
      label: "LX",
      osc: linkCueOsc({ actionId: "go", targetId: "desk" }),
    },
    {
      id: "c_au",
      tAbs: 5,
      departmentId: au.id,
      cueNoDept: "1",
      ordinalGlobal: 2,
      label: "AU",
      osc: linkCueOsc({ actionId: "go", targetId: "desk", armed: false }),
    },
    {
      id: "c_osc",
      tAbs: 5,
      departmentId: lx.id,
      cueNoDept: "2",
      ordinalGlobal: 3,
      label: "OSC cue",
      osc: linkCueOsc({ actionId: "osc", targetId: "udp" }),
    },
  ];

  const midiPlans = planLibraryMidiFiresForCrossing(
    cues,
    4.9,
    5.1,
    lib,
    midiTargets,
    "desk",
    project.departments,
    "edit",
  );
  assert.equal(midiPlans.length, 1);
  assert.equal(midiPlans[0].cueId, "c_lx");
  assert.equal(midiPlans[0].bytes[5], MSC_CMD_GO);

  const oscPlans = planLibraryOscFiresForCrossing(
    cues,
    4.9,
    5.1,
    lib,
    oscTargets,
    "udp",
    undefined,
    project.departments,
    "edit",
  );
  assert.equal(oscPlans.length, 1);
  assert.equal(oscPlans[0].cueId, "c_osc");

  const showPlans = planLibraryMidiFiresForCrossing(
    cues,
    4.9,
    5.1,
    lib,
    midiTargets,
    "desk",
    project.departments,
    "show",
  );
  assert.equal(showPlans.length, 1, "Show Mode still fires armed library MIDI");

  const skips = listLibraryOscSkipsForCrossing(
    cues,
    4.9,
    5.1,
    project.departments,
    "show",
  );
  assert.equal(skips.length, 1);
  assert.equal(skips[0].reason, "cue-disarmed");

  const disarmed = setDepartmentOscArmed(project.departments, lx.id, false);
  const deptPlans = planLibraryMidiFiresForCrossing(
    cues,
    4.9,
    5.1,
    lib,
    midiTargets,
    "desk",
    disarmed,
    "edit",
  );
  assert.equal(deptPlans.length, 0);
}

{
  let project = createProject("Ports");
  project = updateMidiTargets(
    project,
    [
      createMidiTarget({
        id: "t1",
        name: "Desk",
        portId: "abc",
        portName: "USB MIDI",
        dryRun: false,
      }),
    ],
    "t1",
  );
  const json = serializeProject(project);
  const loaded = deserializeProject(json).project;
  assert.equal(loaded.midiTargets.length, 1);
  assert.equal(loaded.defaultMidiTargetId, "t1");
  assert.equal(loaded.midiTargets[0].dryRun, false);

  const rematch = resolveMidiOutputPort(loaded.midiTargets[0], [
    { id: "new-id", name: "USB MIDI" },
  ]);
  assert.equal(rematch.id, "new-id");
}

{
  const lib = normalizeOscLibrary({
    id: "L",
    name: "L",
    actions: [
      {
        id: "legacy",
        name: "Legacy",
        address: "/legacy",
        args: [],
        updatedAt: "t",
      },
    ],
    updatedAt: "t",
  });
  assert.equal(lib.actions[0].kind, undefined);
  assert.match(formatMidiActionPreview({ message: "mscLoad", channel: 1 }), /MSC Load/);
}

console.log("test-midi-library: ok");
