/**
 * B1 arm gates + B2 target-health helpers.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-osc-arm-health.mjs
 */
import assert from "node:assert/strict";
import {
  canArmLibraryOsc,
  createOscAction,
  createOscTarget,
  createProject,
  cueLibraryOscArmedForFire,
  cueOscArmOnlyChange,
  departmentLibraryOscArmed,
  deserializeProject,
  EMPTY_OSC_LIBRARY,
  libraryOscSkipReason,
  linkCueOsc,
  listLibraryOscSkipsForCrossing,
  oscTargetHealthFromProbe,
  oscTargetHealthFromSend,
  oscTargetHealthLabel,
  planConsoleFiresForCrossing,
  planLibraryOscFiresForCrossing,
  serializeProject,
  setDepartmentOscArmed,
  showModeAllowsLibraryOscFire,
  upsertOscAction,
  webOscTargetHealth,
  OSC_TARGET_HEALTH_WEB,
  WING_PACK_V0,
} from "../dist/index.js";

assert.equal(showModeAllowsLibraryOscFire("edit"), true);
assert.equal(showModeAllowsLibraryOscFire("show"), true);
assert.equal(canArmLibraryOsc("show"), true);

{
  const project = createProject("Arm Show");
  const lx = project.departments[1];
  const au = project.departments[2];
  assert.equal(departmentLibraryOscArmed(lx), true);

  let lib = EMPTY_OSC_LIBRARY(() => "lib");
  lib = upsertOscAction(
    lib,
    createOscAction({
      id: "go",
      name: "Go",
      address: "/go",
      args: [],
    }),
  );
  const targets = [
    createOscTarget({
      id: "desk",
      name: "Desk",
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
  ];

  const armedPlans = planLibraryOscFiresForCrossing(
    cues,
    4.9,
    5.1,
    lib,
    targets,
    "desk",
    undefined,
    project.departments,
    "edit",
  );
  assert.equal(armedPlans.length, 1);
  assert.equal(armedPlans[0].cueId, "c_lx");

  const showPlans = planLibraryOscFiresForCrossing(
    cues,
    4.9,
    5.1,
    lib,
    targets,
    "desk",
    undefined,
    project.departments,
    "show",
  );
  assert.equal(showPlans.length, 1, "Show Mode still fires armed library OSC");

  const skips = listLibraryOscSkipsForCrossing(
    cues,
    4.9,
    5.1,
    project.departments,
    "show",
  );
  assert.equal(skips.length, 1);
  assert.equal(skips[0].reason, "cue-disarmed");

  const disarmedDepts = setDepartmentOscArmed(project.departments, lx.id, false);
  assert.equal(departmentLibraryOscArmed(disarmedDepts.find((d) => d.id === lx.id)), false);
  assert.equal(
    cueLibraryOscArmedForFire(cues[0], disarmedDepts),
    false,
  );
  const deptPlans = planLibraryOscFiresForCrossing(
    cues,
    4.9,
    5.1,
    lib,
    targets,
    "desk",
    undefined,
    disarmedDepts,
    "edit",
  );
  assert.equal(deptPlans.length, 0, "department disarm skips library OSC");
  assert.equal(
    libraryOscSkipReason(cues[0], disarmedDepts, "edit"),
    "department-disarmed",
  );

  const rearmed = setDepartmentOscArmed(disarmedDepts, lx.id, true);
  assert.equal(rearmed.find((d) => d.id === lx.id)?.oscArmed, undefined);

  project.departments = setDepartmentOscArmed(project.departments, au.id, false);
  project.songs[0].cues = cues;
  const loaded = deserializeProject(serializeProject(project));
  const loadedAu = loaded.project.departments.find((d) => d.id === au.id);
  assert.equal(loadedAu?.oscArmed, false);
  const loadedLx = loaded.project.departments.find((d) => d.id === lx.id);
  assert.equal(loadedLx?.oscArmed, undefined);
}

{
  const prev = linkCueOsc({ actionId: "go", targetId: "desk" });
  const next = { ...prev, armed: false };
  assert.equal(cueOscArmOnlyChange(prev, next), true);
  assert.equal(cueOscArmOnlyChange(prev, { ...prev, targetId: "other" }), false);
}

{
  const wingCue = {
    id: "w1",
    tAbs: 2,
    departmentId: "au",
    cueNoDept: "1",
    ordinalGlobal: 1,
    label: "Wing",
    console: {
      packId: "wing",
      actions: [{ id: "a1", actionId: "ch.mute", params: { ch: 1, mute: 1 } }],
    },
  };
  const plans = planConsoleFiresForCrossing(
    [wingCue],
    1.9,
    2.1,
    () => WING_PACK_V0,
  );
  assert.equal(plans.length, 1, "Wing console fire ignores library department arm");
}

{
  const ok = oscTargetHealthFromProbe("t1", "127.0.0.1", 9001, {
    sendAccepted: true,
    replyReceived: false,
    error: null,
    detail: "UDP send accepted.",
  });
  assert.equal(ok.state, "send_ok");
  assert.equal(oscTargetHealthLabel(ok), "Send OK");

  const bad = oscTargetHealthFromSend(ok, "t1", "10.255.255.1", 9, {
    ok: false,
    error: "EHOSTUNREACH",
  });
  assert.equal(bad.state, "unreachable");
  assert.equal(bad.lastError, "EHOSTUNREACH");
  assert.equal(oscTargetHealthLabel(bad), "Unreachable");

  const web = webOscTargetHealth("t1", "127.0.0.1", 9001);
  assert.equal(web.state, "web_unavailable");
  assert.equal(web.lastError, OSC_TARGET_HEALTH_WEB);
  assert.equal(oscTargetHealthLabel(web), "Desktop only");
}

console.log("test-osc-arm-health: ok");
