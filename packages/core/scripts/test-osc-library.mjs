/**
 * Personal OSC library model + multi-dept fire batching.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-osc-library.mjs
 */
import assert from "node:assert/strict";
import {
  createOscAction,
  createOscTarget,
  createProject,
  deserializeOscLibraryPack,
  detachCueOsc,
  EMPTY_OSC_LIBRARY,
  importOscLibraryActions,
  linkCueOsc,
  normalizeCueOsc,
  normalizeOscLibrary,
  planLibraryOscFiresForCrossing,
  resolveCueOscAction,
  serializeOscLibraryPack,
  serializeProject,
  deserializeProject,
  summarizeCueOsc,
  upsertOscAction,
} from "../dist/index.js";

let seq = 0;
const idFactory = () => `id_${++seq}`;

// Empty library + upsert
{
  let lib = EMPTY_OSC_LIBRARY(idFactory);
  assert.equal(lib.version, 1);
  assert.equal(lib.actions.length, 0);
  const action = createOscAction({
    id: idFactory(),
    name: "Mute ch 7",
    address: "/ch/7/mute",
    args: [{ type: "i", value: 1 }],
    now: () => "2026-01-01T00:00:00.000Z",
  });
  lib = upsertOscAction(lib, action, () => "2026-01-01T00:00:00.000Z");
  assert.equal(lib.actions.length, 1);
  assert.equal(lib.actions[0].address, "/ch/7/mute");
}

// Cue link resolve + detach snapshot
{
  let lib = EMPTY_OSC_LIBRARY(idFactory);
  const action = createOscAction({
    id: "act_mute",
    name: "Mute 7",
    address: "/ch/7/mute",
    args: [{ type: "i", value: 1 }],
  });
  lib = upsertOscAction(lib, action);
  const linked = linkCueOsc({ actionId: "act_mute", targetId: "tgt1" });
  const resolved = resolveCueOscAction(linked, lib);
  assert.ok(resolved);
  assert.equal(resolved.linked, true);
  assert.equal(resolved.address, "/ch/7/mute");
  assert.deepEqual(resolved.args, [{ type: "i", value: 1 }]);

  const detached = detachCueOsc(linked, lib);
  assert.ok(detached?.detached);
  assert.equal(detached.detached.name, "Mute 7");
  // Library edit must not affect detached snapshot.
  lib = upsertOscAction(
    lib,
    createOscAction({
      id: "act_mute",
      name: "Mute 7 edited",
      address: "/ch/8/mute",
      args: [{ type: "i", value: 0 }],
    }),
  );
  const after = resolveCueOscAction(detached, lib);
  assert.equal(after.linked, false);
  assert.equal(after.address, "/ch/7/mute");
  assert.deepEqual(after.args, [{ type: "i", value: 1 }]);
  assert.match(summarizeCueOsc(detached, lib), /detached/);
}

// Arg overrides
{
  const lib = normalizeOscLibrary({
    id: "L",
    name: "L",
    actions: [
      {
        id: "a1",
        name: "Go",
        address: "/go",
        args: [{ type: "i", value: 1 }],
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    updatedAt: "2026-01-01T00:00:00.000Z",
  });
  const osc = linkCueOsc({
    actionId: "a1",
    argOverrides: [{ type: "i", value: 9 }],
  });
  const resolved = resolveCueOscAction(osc, lib);
  assert.deepEqual(resolved.args, [{ type: "i", value: 9 }]);
}

// Multi-dept same-tick fire batching
{
  const lib = normalizeOscLibrary({
    id: "L",
    name: "L",
    actions: [
      {
        id: "lights",
        name: "LX Go",
        address: "/lx/go",
        args: [],
        updatedAt: "t",
      },
      {
        id: "audio",
        name: "Mute bus",
        address: "/bus/1/mute",
        args: [{ type: "i", value: 1 }],
        updatedAt: "t",
      },
    ],
    updatedAt: "t",
  });
  const targets = [
    createOscTarget({
      id: "desk",
      name: "Desk",
      host: "192.168.3.10",
      port: 9001,
      dryRun: true,
    }),
  ];
  const cues = [
    {
      id: "c_lx",
      tAbs: 10,
      departmentId: "lx",
      cueNoDept: "1",
      ordinalGlobal: 1,
      label: "LX",
      osc: linkCueOsc({ actionId: "lights", targetId: "desk" }),
    },
    {
      id: "c_au",
      tAbs: 10,
      departmentId: "au",
      cueNoDept: "1",
      ordinalGlobal: 2,
      label: "AU",
      osc: linkCueOsc({ actionId: "audio", targetId: "desk" }),
    },
    {
      id: "c_skip",
      tAbs: 10,
      departmentId: "py",
      cueNoDept: "1",
      ordinalGlobal: 3,
      label: "PY",
      osc: linkCueOsc({ actionId: "lights", armed: false }),
    },
  ];
  const plans = planLibraryOscFiresForCrossing(
    cues,
    9.9,
    10.1,
    lib,
    targets,
  );
  assert.equal(plans.length, 2, "disarmed cue skipped; two depts fire together");
  assert.deepEqual(
    plans.map((p) => p.cueId).sort(),
    ["c_au", "c_lx"],
  );
  assert.equal(plans[0].messages.length, 1);
  assert.equal(plans[1].messages.length, 1);
  assert.equal(plans.every((p) => p.target.host === "192.168.3.10"), true);
}

// Project persistence of targets + cue.osc
{
  const project = createProject("OSC Show");
  const target = createOscTarget({
    id: "t1",
    name: "Wing-ish",
    host: "10.0.0.5",
    port: 2223,
    dryRun: false,
  });
  project.oscTargets = [target];
  project.defaultOscTargetId = "t1";
  const song = project.songs[0];
  song.cues = [
    {
      id: "cue1",
      tAbs: 1,
      departmentId: project.departments[0].id,
      cueNoDept: "1",
      ordinalGlobal: 1,
      label: "Hit",
      osc: normalizeCueOsc({
        actionId: "act1",
        targetId: "t1",
        armed: true,
      }),
    },
  ];
  const json = serializeProject(project);
  const loaded = deserializeProject(json);
  assert.equal(loaded.project.oscTargets?.length, 1);
  assert.equal(loaded.project.oscTargets[0].host, "10.0.0.5");
  assert.equal(loaded.project.defaultOscTargetId, "t1");
  assert.equal(loaded.project.songs[0].cues[0].osc?.actionId, "act1");
}

// .socdlib round-trip + import merge
{
  let lib = EMPTY_OSC_LIBRARY(() => "lib1");
  lib = upsertOscAction(
    lib,
    createOscAction({
      id: "shared",
      name: "Shared",
      address: "/a",
      args: [],
    }),
  );
  const pack = serializeOscLibraryPack(lib);
  assert.match(pack, /"kind": "socdlib"/);
  const parsed = deserializeOscLibraryPack(pack, () => "lib2");
  assert.equal(parsed.actions.length, 1);
  assert.equal(parsed.actions[0].id, "shared");

  const dest = EMPTY_OSC_LIBRARY(() => "dest");
  const merged = importOscLibraryActions(dest, parsed, () => "new_id");
  assert.equal(merged.imported, 1);
  assert.equal(merged.library.actions[0].id, "shared");
  // Collision gets a new id
  const again = importOscLibraryActions(
    merged.library,
    parsed,
    () => "collision_new",
  );
  assert.equal(again.imported, 1);
  assert.equal(again.library.actions.length, 2);
  assert.ok(again.library.actions.some((a) => a.id === "collision_new"));
}

console.log("test-osc-library: ok");
