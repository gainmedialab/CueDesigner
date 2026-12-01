/**
 * Wing desk pack catalog encode + summary + fire-crossing helpers.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-wing-pack.mjs
 */
import assert from "node:assert/strict";
import {
  BUILTIN_DESK_PACKS,
  DEFAULT_CONSOLE_TARGET,
  WING_CATEGORY_TREE,
  WING_OSC_DEFAULT_PORT,
  WING_PACK_V0,
  collectCategoryIds,
  createProject,
  cuesCrossedForward,
  deskPackForTargetKind,
  deserializeProject,
  encodeDeskPackAction,
  encodeOscMessage,
  findCategoryNode,
  formatOscMessagePreview,
  isConsoleNumericDraft,
  normalizeConsoleTarget,
  parseConsoleNumericParam,
  planCueConsoleFire,
  planConsoleFiresForCrossing,
  searchDeskPackActions,
  serializeProject,
  summarizeCueConsole,
  updateConsoleTarget,
  wingPackActionCount,
} from "../dist/index.js";

assert.equal(WING_OSC_DEFAULT_PORT, 2223);
assert.equal(WING_PACK_V0.id, "wing");
assert.ok(WING_PACK_V0.actions.length >= 60, "broad catalog expected");
assert.equal(wingPackActionCount(), WING_PACK_V0.actions.length);
assert.ok(WING_PACK_V0.categories?.length >= 8);
assert.equal(BUILTIN_DESK_PACKS.length, 1);
assert.equal(deskPackForTargetKind("wing")?.id, "wing");
assert.equal(deskPackForTargetKind("none"), null);

// Unique action ids
{
  const ids = WING_PACK_V0.actions.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
}

// Category tree covers nested browse (Channels → Strip / Sends)
{
  assert.equal(WING_CATEGORY_TREE, WING_PACK_V0.categories);
  const channels = findCategoryNode(WING_CATEGORY_TREE, "channels");
  assert.ok(channels?.children?.some((c) => c.id === "channels.sends"));
  const ids = collectCategoryIds(channels);
  assert.ok(ids.has("channels"));
  assert.ok(ids.has("channels.strip"));
  assert.ok(ids.has("channels.eq"));
}

// Snapshot recall → two OSC messages
{
  const msgs = encodeDeskPackAction(WING_PACK_V0, "snap.recall", { index: 12 });
  assert.ok(msgs);
  assert.equal(msgs.length, 2);
  assert.equal(msgs[0].address, "/$ctl/lib/$actionidx");
  assert.deepEqual(msgs[0].args, [{ type: "i", value: 12 }]);
  assert.equal(msgs[1].address, "/$ctl/lib/$action");
  assert.deepEqual(msgs[1].args, [{ type: "s", value: "GO" }]);
  const packet = encodeOscMessage(msgs[0].address, msgs[0].args);
  assert.ok(packet.byteLength > 0);
  assert.match(formatOscMessagePreview(msgs[0]), /actionidx/);
}

// Channel mute / unmute
{
  const mute = encodeDeskPackAction(WING_PACK_V0, "ch.mute", { ch: 7, mute: 1 });
  assert.equal(mute[0].address, "/ch/7/mute");
  assert.deepEqual(mute[0].args, [{ type: "i", value: 1 }]);
  const unmute = encodeDeskPackAction(WING_PACK_V0, "ch.mute", {
    ch: 7,
    mute: 0,
  });
  assert.deepEqual(unmute[0].args, [{ type: "i", value: 0 }]);
}

// DCA level float
{
  const msgs = encodeDeskPackAction(WING_PACK_V0, "dca.level", {
    dca: 1,
    db: -3,
  });
  assert.equal(msgs[0].address, "/dca/1/fdr");
  assert.equal(msgs[0].args[0].type, "f");
  assert.equal(msgs[0].args[0].value, -3);
}

// Numeric inspector drafts: allow `-` / intermediates; commit clamps
{
  const db = WING_PACK_V0.actions
    .find((a) => a.id === "dca.level")
    ?.params.find((p) => p.id === "db");
  assert.ok(db);
  assert.equal(isConsoleNumericDraft("-", "float"), true);
  assert.equal(isConsoleNumericDraft("-.", "float"), true);
  assert.equal(isConsoleNumericDraft("-12.5", "float"), true);
  assert.equal(isConsoleNumericDraft("1e3", "float"), false);
  assert.equal(isConsoleNumericDraft("-", "int"), true);
  assert.equal(isConsoleNumericDraft("12", "int"), true);
  assert.equal(isConsoleNumericDraft("12.5", "int"), false);
  assert.equal(parseConsoleNumericParam("-", db), db.default);
  assert.equal(parseConsoleNumericParam("-6", db), -6);
  assert.equal(parseConsoleNumericParam("-200", db), db.min);
  assert.equal(parseConsoleNumericParam("99", db), db.max);
  const ch = WING_PACK_V0.actions
    .find((a) => a.id === "ch.mute")
    ?.params.find((p) => p.id === "ch");
  assert.ok(ch);
  assert.equal(parseConsoleNumericParam("7", ch), 7);
  assert.equal(parseConsoleNumericParam("0", ch), ch.min);
}

// Expanded encodes: send, EQ band path, matrix, FX, USB
{
  const send = encodeDeskPackAction(WING_PACK_V0, "ch.send_lvl", {
    ch: 3,
    send: 5,
    db: -6,
  });
  assert.equal(send[0].address, "/ch/3/send/5/lvl");
  assert.equal(send[0].args[0].value, -6);

  const eq = encodeDeskPackAction(WING_PACK_V0, "ch.eq_band_gain", {
    ch: 2,
    band: 3,
    db: 1.5,
  });
  assert.equal(eq[0].address, "/ch/2/eq/3g");

  const mtx = encodeDeskPackAction(WING_PACK_V0, "mtx.mute", {
    mtx: 2,
    mute: 1,
  });
  assert.equal(mtx[0].address, "/mtx/2/mute");

  const fx = encodeDeskPackAction(WING_PACK_V0, "fx.model", {
    fx: 1,
    mdl: "HALL",
  });
  assert.equal(fx[0].address, "/fx/1/mdl");
  assert.deepEqual(fx[0].args, [{ type: "s", value: "HALL" }]);

  const play = encodeDeskPackAction(WING_PACK_V0, "play.action", {
    action: "STOP",
  });
  assert.equal(play[0].address, "/play/$action");
  assert.deepEqual(play[0].args, [{ type: "s", value: "STOP" }]);
}

// Search + nested category filter
{
  const hits = searchDeskPackActions(WING_PACK_V0, "snap");
  assert.ok(hits.some((a) => a.id === "snap.recall"));
  const muted = searchDeskPackActions(WING_PACK_V0, "mute", "channels");
  assert.ok(muted.length >= 1);
  assert.ok(muted.every((a) => a.category.startsWith("channels")));
  const sends = searchDeskPackActions(WING_PACK_V0, "", "channels.sends");
  assert.ok(sends.every((a) => a.category === "channels.sends"));
  assert.ok(sends.some((a) => a.id === "ch.send_lvl"));
}

// Cue summary
{
  const summary = summarizeCueConsole(WING_PACK_V0, {
    packId: "wing",
    actions: [
      { id: "a1", actionId: "snap.recall", params: { index: 12 } },
      { id: "a2", actionId: "ch.mute", params: { ch: 7, mute: 0 } },
      { id: "a3", actionId: "dca.mute", params: { dca: 1, mute: 1 } },
    ],
  });
  assert.equal(summary, "Wing · Snap 12 + 2 more");
}

// Crossing detection
{
  const cues = [
    { id: "1", tAbs: 1, console: { packId: "wing", actions: [] } },
    { id: "2", tAbs: 2, console: { packId: "wing", actions: [{ id: "r", actionId: "snap.go_next", params: {} }] } },
    { id: "3", tAbs: 3 },
  ];
  assert.deepEqual(
    cuesCrossedForward(cues, 1.5, 2.5).map((c) => c.id),
    ["2"],
  );
  assert.deepEqual(cuesCrossedForward(cues, 2.5, 1.5), []);
  assert.deepEqual(cuesCrossedForward(cues, 2, 2), []);
}

// Fire plan continue-on-unknown
{
  const cue = {
    id: "c1",
    label: "Verse",
    tAbs: 5,
    departmentId: "d",
    cueNoDept: "1",
    ordinalGlobal: 1,
    console: {
      packId: "wing",
      actions: [
        { id: "a", actionId: "snap.recall", params: { index: 3 } },
        { id: "b", actionId: "nope.missing", params: {} },
        { id: "c", actionId: "main.mute", params: { main: 1, mute: 0 } },
      ],
    },
  };
  const plan = planCueConsoleFire(cue, WING_PACK_V0);
  assert.ok(plan);
  assert.equal(plan.messages.length, 3); // 2 snap + 1 main
  assert.equal(plan.warnings.length, 1);
  assert.match(plan.warnings[0], /nope.missing/);
}

{
  const cues = [
    {
      id: "c1",
      label: "A",
      tAbs: 1.0,
      departmentId: "d",
      cueNoDept: "1",
      ordinalGlobal: 1,
      console: {
        packId: "wing",
        actions: [{ id: "a", actionId: "snap.go_next", params: {} }],
      },
    },
  ];
  const plans = planConsoleFiresForCrossing(cues, 0.9, 1.1, () => WING_PACK_V0);
  assert.equal(plans.length, 1);
  assert.equal(plans[0].messages[0].args[0].value, "GONEXT");
}

// Project consoleTarget persist round-trip (no schema bump)
{
  let p = createProject("Wing show");
  assert.equal(p.consoleTarget.kind, "none");
  assert.equal(p.consoleTarget.dryRun, true);
  p = updateConsoleTarget(p, {
    kind: "wing",
    host: "192.168.1.50",
    port: 2223,
    dryRun: false,
  });
  assert.equal(p.consoleTarget.kind, "wing");
  const file = deserializeProject(serializeProject(p));
  assert.equal(file.project.consoleTarget.kind, "wing");
  assert.equal(file.project.consoleTarget.host, "192.168.1.50");
  assert.equal(file.project.consoleTarget.port, 2223);
  assert.equal(file.project.consoleTarget.dryRun, false);

  // Legacy project without consoleTarget
  const legacy = JSON.parse(serializeProject(createProject("old")));
  delete legacy.project.consoleTarget;
  const loaded = deserializeProject(JSON.stringify(legacy));
  assert.deepEqual(
    normalizeConsoleTarget(loaded.project.consoleTarget),
    DEFAULT_CONSOLE_TARGET,
  );
}

console.log(
  `test-wing-pack: ok (${WING_PACK_V0.actions.length} actions, ${WING_CATEGORY_TREE.length} top categories)`,
);
