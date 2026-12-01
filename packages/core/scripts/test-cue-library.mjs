/**
 * Personal cue library capture / search / apply helpers.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-cue-library.mjs
 */
import assert from "node:assert/strict";
import {
  applyLibraryEntryToCue,
  captureCueToLibrary,
  createCue,
  draftCueFromLibraryEntry,
  normalizeCueLibraryStore,
  placeCue,
  recomputeOrdinals,
  removeLibraryEntry,
  renameLibraryEntry,
  searchCueLibrary,
  summarizeLibraryEntry,
  upsertLibraryEntry,
} from "../dist/index.js";

let seq = 0;
const idFactory = () => `id_${++seq}`;

const draft = createCue({
  id: idFactory(),
  tAbs: 12.5,
  departmentId: "audio",
  cueNoDept: "3",
  label: "Snap stack",
  note: "Verse A",
  console: {
    packId: "wing",
    actions: [
      {
        id: idFactory(),
        actionId: "snap.recall",
        params: { index: 12 },
      },
      {
        id: idFactory(),
        actionId: "ch.mute",
        params: { ch: 7, mute: 1 },
      },
    ],
  },
});
const cue = recomputeOrdinals(placeCue([], draft))[0];

const entry = captureCueToLibrary(cue, "  Verse snap  ", idFactory, () =>
  "2026-01-01T00:00:00.000Z",
);
assert.equal(entry.name, "Verse snap");
assert.equal(entry.label, "Snap stack");
assert.equal(entry.note, "Verse A");
assert.equal(entry.console?.packId, "wing");
assert.equal(entry.console?.actions.length, 2);
assert.equal(entry.console?.actions[0].actionId, "snap.recall");
assert.equal(entry.console?.actions[0].params.index, 12);
// Library must not keep show-specific timing / department.
assert.equal("tAbs" in entry, false);
assert.equal("departmentId" in entry, false);

assert.match(summarizeLibraryEntry(entry), /Wing · 2 actions/);

let store = { version: 1, entries: [] };
store = upsertLibraryEntry(store, entry);
assert.equal(store.entries.length, 1);
store = upsertLibraryEntry(store, {
  ...entry,
  name: "Verse snap v2",
  updatedAt: "2026-01-02T00:00:00.000Z",
});
assert.equal(store.entries.length, 1);
assert.equal(store.entries[0].name, "Verse snap v2");

const other = captureCueToLibrary(
  { ...cue, id: idFactory(), label: "Mute bus", console: undefined },
  "Mute bus",
  idFactory,
);
store = upsertLibraryEntry(store, other);
assert.equal(searchCueLibrary(store.entries, "snap").length, 1);
assert.equal(searchCueLibrary(store.entries, "mute bus").length, 1);
assert.equal(searchCueLibrary(store.entries, "ch.mute").length, 1);
assert.equal(searchCueLibrary(store.entries, "").length, 2);

store = renameLibraryEntry(store, entry.id, "  Renamed  ");
assert.equal(store.entries.find((e) => e.id === entry.id)?.name, "Renamed");

const appliedActions = applyLibraryEntryToCue(
  { ...cue, label: "Keep me", console: undefined },
  entry,
  "actions",
  idFactory,
);
assert.equal(appliedActions.label, "Keep me");
assert.equal(appliedActions.console?.actions.length, 2);
assert.notEqual(
  appliedActions.console?.actions[0].id,
  entry.console.actions[0].id,
);

const appliedAll = applyLibraryEntryToCue(cue, entry, "template", idFactory);
assert.equal(appliedAll.label, "Snap stack");
assert.equal(appliedAll.note, "Verse A");

const placed = draftCueFromLibraryEntry({
  entry,
  id: idFactory(),
  tAbs: 4,
  departmentId: "lighting",
  cueNoDept: "9",
  idFactory,
});
assert.equal(placed.tAbs, 4);
assert.equal(placed.departmentId, "lighting");
assert.equal(placed.cueNoDept, "9");
assert.equal(placed.label, "Snap stack");
assert.equal(placed.console?.actions.length, 2);

store = removeLibraryEntry(store, entry.id);
assert.equal(store.entries.length, 1);
assert.equal(store.entries[0].id, other.id);

const normalized = normalizeCueLibraryStore({
  version: 99,
  entries: [
    { id: "bad" },
    {
      id: "ok",
      name: "OK",
      label: "OK",
      createdAt: "t",
      updatedAt: "t",
      console: {
        packId: "wing",
        actions: [{ id: "a1", actionId: "snap.recall", params: { index: 1 } }],
      },
    },
  ],
});
assert.equal(normalized.version, 1);
assert.equal(normalized.entries.length, 1);
assert.equal(normalized.entries[0].id, "ok");

console.log(
  JSON.stringify({
    ok: true,
    capture: true,
    search: true,
    apply: true,
    draft: true,
    normalize: true,
  }),
);
