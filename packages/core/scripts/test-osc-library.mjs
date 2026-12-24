/**
 * Personal OSC library model + multi-dept fire batching.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-osc-library.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createOscAction,
  createOscTarget,
  createProject,
  deserializeOscLibraryPack,
  detachCueOsc,
  EMPTY_OSC_LIBRARY,
  encodeOscLibraryDevicePackAction,
  importOscLibraryActions,
  importOscLibraryFile,
  importWingDevicePackIntoLibrary,
  importedLibraryActionId,
  parseOscLibraryFile,
  parseOscLibraryImportCsv,
  parseOscLibraryImportJson,
  libraryHasWingDevicePack,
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
  liveWingLibraryActionName,
  wingLibraryActionId,
  wingPackActionCount,
  WING_PACK_V0,
} from "../dist/index.js";

const fixturesDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures",
);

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

// A6: Wing catalog → devicePack library actions
{
  let lib = EMPTY_OSC_LIBRARY(() => "lib_wing");
  lib = upsertOscAction(
    lib,
    createOscAction({
      id: "personal_go",
      name: "Personal go",
      address: "/go",
      args: [],
    }),
  );
  const first = importWingDevicePackIntoLibrary(lib, () => "t1");
  assert.equal(first.imported, wingPackActionCount());
  assert.equal(first.updated, 0);
  assert.equal(libraryHasWingDevicePack(first.library), true);
  assert.ok(
    first.library.actions.some((a) => a.id === "personal_go"),
    "personal actions survive pack import",
  );
  const mute = first.library.actions.find(
    (a) => a.id === wingLibraryActionId("ch.mute"),
  );
  assert.ok(mute);
  assert.equal(mute.source, "devicePack");
  assert.equal(mute.device, "wing");
  assert.equal(mute.packActionId, "ch.mute");
  assert.equal(mute.address, "/ch/1/mute");

  const recall = importWingDevicePackIntoLibrary(first.library, () => "t2");
  assert.equal(recall.imported, 0);
  assert.equal(recall.updated, wingPackActionCount());
  assert.equal(
    recall.library.actions.filter((a) => a.source === "devicePack").length,
    wingPackActionCount(),
  );

  const linked = linkCueOsc({
    actionId: wingLibraryActionId("ch.mute"),
    targetId: "desk",
    packParams: { ch: 7, mute: 1 },
  });
  const resolved = resolveCueOscAction(
    linked,
    recall.library,
    encodeOscLibraryDevicePackAction,
  );
  assert.ok(resolved);
  assert.equal(resolved.address, "/ch/7/mute");
  assert.deepEqual(resolved.args, [{ type: "i", value: 1 }]);
  assert.match(
    liveWingLibraryActionName(mute, { ch: 7, mute: 1 }),
    /Channel 7/,
  );

  const snap = linkCueOsc({
    actionId: wingLibraryActionId("snap.recall"),
    packParams: { index: 12 },
  });
  const snapResolved = resolveCueOscAction(
    snap,
    recall.library,
    encodeOscLibraryDevicePackAction,
  );
  assert.equal(snapResolved.messages.length, 2);
  assert.equal(snapResolved.messages[0].address, "/$ctl/lib/$actionidx");
  assert.equal(snapResolved.messages[1].args[0].value, "GO");

  const detached = detachCueOsc(linked, recall.library, {
    name: resolved.name,
    address: resolved.address,
    args: resolved.args,
    messages: resolved.messages,
  });
  assert.equal(detached.detached.address, "/ch/7/mute");

  const packJson = serializeOscLibraryPack(recall.library);
  const parsed = deserializeOscLibraryPack(packJson, () => "lib_parsed");
  const parsedMute = parsed.actions.find(
    (a) => a.id === wingLibraryActionId("ch.mute"),
  );
  assert.equal(parsedMute.source, "devicePack");
  assert.equal(parsedMute.device, "wing");

  const dest = EMPTY_OSC_LIBRARY(() => "dest_pack");
  const merged = importOscLibraryActions(dest, parsed, () => "new_pack_id");
  const again = importOscLibraryActions(
    merged.library,
    parsed,
    () => "should_not_dup",
  );
  assert.equal(
    again.library.actions.filter((a) => a.source === "devicePack").length,
    wingPackActionCount(),
    ".socdlib recall updates pack rows in place",
  );

  const targets = [
    createOscTarget({
      id: "desk",
      name: "Wing",
      host: "192.168.3.10",
      port: 2223,
      dryRun: true,
    }),
  ];
  const cues = [
    {
      id: "c_pack",
      tAbs: 4,
      departmentId: "au",
      cueNoDept: "1",
      ordinalGlobal: 1,
      label: "Mute 7",
      osc: linked,
    },
    {
      id: "c_snap",
      tAbs: 4,
      departmentId: "lx",
      cueNoDept: "1",
      ordinalGlobal: 2,
      label: "Snap",
      osc: snap,
    },
  ];
  const plans = planLibraryOscFiresForCrossing(
    cues,
    3.9,
    4.1,
    recall.library,
    targets,
    "desk",
    encodeOscLibraryDevicePackAction,
  );
  assert.equal(plans.length, 2);
  const snapPlan = plans.find((p) => p.cueId === "c_snap");
  assert.equal(snapPlan.messages.length, 2);
  const mutePlan = plans.find((p) => p.cueId === "c_pack");
  assert.equal(mutePlan.messages[0].address, "/ch/7/mute");
  assert.equal(WING_PACK_V0.id, "wing");
}

// A7: generic JSON / CSV import (fixtures) → source imported + stable ids
{
  const jsonText = fs.readFileSync(
    path.join(fixturesDir, "osc-library-import.sample.json"),
    "utf8",
  );
  const csvText = fs.readFileSync(
    path.join(fixturesDir, "osc-library-import.sample.csv"),
    "utf8",
  );

  const jsonParsed = parseOscLibraryImportJson(jsonText, () => "json_lib", () => "t-json");
  assert.equal(jsonParsed.error, undefined);
  assert.equal(jsonParsed.library.actions.length, 2);
  const go = jsonParsed.library.actions.find(
    (a) => a.id === importedLibraryActionId("desk.go"),
  );
  assert.ok(go);
  assert.equal(go.source, "imported");
  assert.equal(go.name, "Desk GO");
  assert.equal(go.address, "/desk/go");
  assert.deepEqual(go.args, [{ type: "i", value: 1 }]);
  const blackout = jsonParsed.library.actions.find(
    (a) => a.id === importedLibraryActionId("lx.blackout"),
  );
  assert.ok(blackout);
  assert.deepEqual(blackout.args, [{ type: "T" }]);

  const csvParsed = parseOscLibraryImportCsv(csvText, () => "csv_lib", () => "t-csv");
  assert.equal(csvParsed.error, undefined);
  assert.equal(csvParsed.library.actions.length, 2);
  const csvGo = csvParsed.library.actions.find(
    (a) => a.id === importedLibraryActionId("desk.go"),
  );
  assert.ok(csvGo);
  assert.equal(csvGo.source, "imported");
  assert.deepEqual(csvGo.args, [{ type: "i", value: 1 }]);
  const csvBlackout = csvParsed.library.actions.find(
    (a) => a.id === importedLibraryActionId("lx.blackout"),
  );
  assert.deepEqual(csvBlackout.args, [{ type: "T" }]);

  const detectedJson = parseOscLibraryFile(
    jsonText,
    "osc-library-import.sample.json",
    () => "det_json",
  );
  assert.equal(detectedJson.format, "json");
  const detectedCsv = parseOscLibraryFile(
    csvText,
    "osc-library-import.sample.csv",
    () => "det_csv",
  );
  assert.equal(detectedCsv.format, "csv");

  let dest = EMPTY_OSC_LIBRARY(() => "dest_import");
  dest = upsertOscAction(
    dest,
    createOscAction({
      id: "personal_go",
      name: "Personal go",
      address: "/go",
      args: [],
    }),
  );
  dest = importWingDevicePackIntoLibrary(dest, () => "t-pack").library;
  const first = importOscLibraryFile(
    dest,
    jsonText,
    "osc-library-import.sample.json",
    () => "new_import_id",
    () => "t-imp1",
  );
  assert.equal(first.imported, 2);
  assert.equal(first.format, "json");
  assert.ok(first.library.actions.some((a) => a.id === "personal_go"));
  assert.equal(
    first.library.actions.filter((a) => a.source === "devicePack").length,
    wingPackActionCount(),
    "Wing pack rows survive generic import",
  );
  const importedGo = first.library.actions.find(
    (a) => a.id === importedLibraryActionId("desk.go"),
  );
  assert.equal(importedGo.source, "imported");

  const again = importOscLibraryFile(
    first.library,
    csvText,
    "osc-library-import.sample.csv",
    () => "should_not_dup",
    () => "t-imp2",
  );
  assert.equal(again.imported, 2);
  assert.equal(
    again.library.actions.filter((a) => a.source === "imported").length,
    2,
    "CSV re-import updates imported ids in place",
  );
  const recalled = again.library.actions.find(
    (a) => a.id === importedLibraryActionId("lx.blackout"),
  );
  assert.deepEqual(recalled.args, [{ type: "T" }]);

  const pack = serializeOscLibraryPack(again.library);
  const roundTrip = deserializeOscLibraryPack(pack, () => "rt");
  const rtGo = roundTrip.actions.find(
    (a) => a.id === importedLibraryActionId("desk.go"),
  );
  assert.equal(rtGo.source, "imported");

  const derived = parseOscLibraryImportJson(
    JSON.stringify({
      actions: [{ name: "Cue next", address: "cue/next", args: [2, 0.5, "GO"] }],
    }),
    () => "derived_lib",
    () => "t-der",
  );
  assert.equal(derived.library.actions.length, 1);
  assert.equal(
    derived.library.actions[0].id,
    importedLibraryActionId("cue-next:cue-next"),
  );
  assert.equal(derived.library.actions[0].address, "/cue/next");
  assert.deepEqual(derived.library.actions[0].args, [
    { type: "i", value: 2 },
    { type: "f", value: 0.5 },
    { type: "s", value: "GO" },
  ]);

  const skipped = parseOscLibraryImportCsv(
    "name,address,args\n,/,1\nGood,/ok,\n",
    () => "skip_lib",
  );
  assert.equal(skipped.library.actions.length, 1);
  assert.equal(skipped.skipped, 1);
}

console.log("test-osc-library: ok");
