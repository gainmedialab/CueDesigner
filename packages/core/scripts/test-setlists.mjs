/**
 * Phase B: named setlists, membership edits (add / remove / reorder), reprise
 * slot tracking, multi-song export scopes.
 */
import assert from "node:assert/strict";
import {
  activeSlotIndex,
  addSong,
  addSongToSetlist,
  applyProjectView,
  buildScopedExportPack,
  countScopedExportCues,
  createCue,
  createNamedSetlist,
  createProject,
  deleteSetlist,
  deleteSong,
  deserializeProject,
  duplicateSetlist,
  exportScopeEntries,
  getActiveSetlist,
  getActiveSong,
  moveSetlistItem,
  placeCue,
  projectViewForSong,
  removeSetlistItem,
  renameSetlist,
  saveSetlistAs,
  serializeProject,
  setActiveSetlist,
  setActiveSong,
  setlistSlots,
  setlistStats,
  setlistsReferencingSong,
  songSwitcherLabel,
  stepActiveSong,
} from "../dist/index.js";

function withCues(project, songId, count) {
  const view = projectViewForSong(project, songId);
  const dept = project.departments[0].id;
  let cues = view.cues;
  for (let i = 0; i < count; i += 1) {
    cues = placeCue(
      cues,
      createCue({ id: `${songId}-c${i}`, tAbs: 1 + i, departmentId: dept, cueNoDept: String(i + 1), label: `Cue ${i + 1}` }),
    );
  }
  return applyProjectView(project, { ...view, cues });
}

function build() {
  let p = createProject("Tour");
  const s1 = p.songs[0];
  p = addSong(p, { name: "Intro" }).project; // Song 1 renamed below
  const a = addSong(p, { name: "Neon" });
  p = a.project;
  const b = addSong(p, { name: "Encore" });
  p = b.project;
  p = withCues(p, p.songs[0].id, 2);
  p = withCues(p, p.songs[1].id, 1);
  p = withCues(p, a.song.id, 3);
  p = withCues(p, b.song.id, 1);
  return { p, ids: [s1.id, p.songs[1].id, a.song.id, b.song.id] };
}

const { p: base, ids } = build();
assert.equal(base.songs.length, 4);
const slotNames = () => setlistSlots(base).map((s) => s.song.name);
assert.equal(setlistSlots(base).length, 4);

// ── membership ──────────────────────────────────────────────────────
let p = base;
const items = getActiveSetlist(p).items;
p = moveSetlistItem(p, items[3].itemId, 0);
assert.equal(getActiveSetlist(p).items[0].itemId, items[3].itemId);
assert.equal(getActiveSetlist(p).items.length, 4);
assert.equal(moveSetlistItem(p, "nope", 0), p);
assert.equal(moveSetlistItem(p, items[3].itemId, 0), p, "no-op keeps identity");
assert.equal(p.songs.length, 4, "reorder never touches songs");

// remove slot keeps the song + cues
const removed = getActiveSetlist(p).items[1];
const cuesBefore = p.songs.map((s) => s.cues.length);
p = removeSetlistItem(p, removed.itemId);
assert.equal(getActiveSetlist(p).items.length, 3);
assert.deepEqual(p.songs.map((s) => s.cues.length), cuesBefore);
assert.equal(setlistsReferencingSong(p, removed.songId).length, 0);

// reprise: same song twice, correct slot tracked
{
  const songId = ids[2];
  const r = addSongToSetlist(p, songId, { index: 0 });
  p = r.project;
  assert.ok(r.item);
  const twice = setlistSlots(p).filter((s) => s.song.id === songId);
  assert.equal(twice.length, 2);
  const [first, second] = twice;
  let q = setActiveSong(p, songId, second.item.itemId);
  assert.equal(activeSlotIndex(q), second.index, "reprise slot highlights the chosen item");
  assert.equal(songSwitcherLabel(q).slot, second.index + 1);
  q = setActiveSong(p, songId);
  assert.equal(activeSlotIndex(q), first.index, "no item id → first slot");
  // stepping lands on slot items, not just songs
  q = setActiveSong(p, songId, first.item.itemId);
  const stepped = stepActiveSong(q, 1);
  assert.equal(activeSlotIndex(stepped), first.index + 1);
  // removing the active slot moves to the neighbour
  q = setActiveSong(p, songId, second.item.itemId);
  const afterRemove = removeSetlistItem(q, second.item.itemId);
  assert.notEqual(activeSlotIndex(afterRemove), -1);
  assert.equal(setlistSlots(afterRemove).filter((s) => s.song.id === songId).length, 1);
  p = r.project;
}

// removing the last slot keeps the active song valid
{
  let q = createNamedSetlist(base, "Solo", { songIds: [ids[0]] }).project;
  const only = getActiveSetlist(q).items[0];
  q = removeSetlistItem(q, only.itemId);
  assert.equal(getActiveSetlist(q).items.length, 0);
  assert.ok(getActiveSong(q));
  assert.equal(q.songs.length, 4);
  assert.equal(stepActiveSong(q, 1), q);
}

// stats
{
  const stats = setlistStats(base);
  assert.equal(stats.songCount, 4);
  assert.equal(stats.cueCount, 7);
}

// ── named setlists ─────────────────────────────────────────────────
{
  let q = base;
  const first = getActiveSetlist(q);
  const dup = duplicateSetlist(q, first.id, { name: "Festival Short" });
  q = dup.project;
  assert.equal(q.setlists.length, 2);
  assert.notEqual(dup.setlist.id, first.id);
  assert.deepEqual(
    dup.setlist.items.map((i) => i.songId),
    first.items.map((i) => i.songId),
  );
  assert.ok(dup.setlist.items.every((it, i) => it.itemId !== first.items[i].itemId), "fresh slot ids");
  assert.equal(q.activeSetlistId, first.id, "duplicate does not switch");

  // edit the copy; original untouched
  q = setActiveSetlist(q, dup.setlist.id);
  assert.equal(getActiveSetlist(q).name, "Festival Short");
  q = removeSetlistItem(q, getActiveSetlist(q).items[3].itemId);
  assert.equal(getActiveSetlist(q).items.length, 3);
  assert.equal(q.setlists[0].items.length, 4);

  // recall keeps the active song when it belongs, else slot 1
  q = setActiveSong(q, ids[0]);
  const recalled = setActiveSetlist(q, first.id);
  assert.equal(recalled.activeSongId, ids[0]);
  const lonely = createNamedSetlist(q, "Only Neon", { songIds: [ids[2]], activate: false }).project;
  const toLonely = setActiveSetlist(lonely, lonely.setlists.at(-1).id);
  assert.equal(toLonely.activeSongId, ids[2]);

  // unique names
  const again = duplicateSetlist(q, first.id, { name: "Festival Short" });
  assert.equal(again.setlist.name, "Festival Short 2");

  // rename
  q = renameSetlist(q, dup.setlist.id, "  Festival 45  ");
  assert.equal(q.setlists.find((l) => l.id === dup.setlist.id).name, "Festival 45");
  assert.equal(renameSetlist(q, dup.setlist.id, "   "), q);

  // save current order as
  let r = moveSetlistItem(base, getActiveSetlist(base).items[3].itemId, 0);
  r = setActiveSong(r, ids[1]);
  const saved = saveSetlistAs(r, "Reordered");
  assert.equal(saved.project.activeSetlistId, saved.setlist.id);
  assert.equal(saved.project.activeSongId, ids[1]);
  assert.equal(
    saved.setlist.items.map((i) => i.songId).join(),
    getActiveSetlist(r).items.map((i) => i.songId).join(),
  );
  assert.equal(activeSlotIndex(saved.project), getActiveSetlist(r).items.findIndex((i) => i.songId === ids[1]));

  // delete: never last, active falls back, songs survive
  const del = deleteSetlist(saved.project, saved.setlist.id);
  assert.equal(del.setlists.length, 1);
  assert.equal(del.activeSetlistId, del.setlists[0].id);
  assert.equal(del.songs.length, 4);
  assert.equal(deleteSetlist(del, del.setlists[0].id), del, "last setlist is never deleted");
  assert.equal(deleteSetlist(del, "missing"), del);

  // new setlist seeded with the active song
  const fresh = createNamedSetlist(base, "TV Promo");
  assert.equal(fresh.setlist.items.length, 1);
  assert.equal(fresh.setlist.items[0].songId, base.activeSongId);
  assert.equal(fresh.project.activeSetlistId, fresh.setlist.id);
}

// deleting a song removes it from every setlist
{
  let q = duplicateSetlist(base, base.setlists[0].id, { name: "Copy" }).project;
  q = deleteSong(q, ids[2]);
  assert.ok(q.setlists.every((l) => l.items.every((i) => i.songId !== ids[2])));
}

// ── persistence: activeItemId + multiple setlists ──────────────────
{
  let q = addSongToSetlist(base, ids[2], { index: 0 }).project;
  const second = setlistSlots(q).filter((s) => s.song.id === ids[2])[1];
  q = setActiveSong(q, ids[2], second.item.itemId);
  q = duplicateSetlist(q, q.activeSetlistId, { name: "Alt" }).project;
  const { project: back } = deserializeProject(serializeProject(q));
  assert.equal(back.setlists.length, 2);
  assert.equal(back.activeItemId, second.item.itemId);
  assert.equal(activeSlotIndex(back), second.index);
  // stale activeItemId is dropped on load
  const raw = JSON.parse(serializeProject(q));
  raw.project.activeItemId = "ghost";
  assert.equal(deserializeProject(JSON.stringify(raw)).project.activeItemId, undefined);
}

// ── export scopes ──────────────────────────────────────────────────
{
  let q = base;
  q = addSongToSetlist(q, ids[0]).project; // reprise at the end
  q = setActiveSong(q, ids[0]);
  const fmts = ["generic-csv", "magicq"];
  const one = buildScopedExportPack(q, "song", fmts);
  assert.ok(one.length >= 2);
  assert.ok(one.every((f) => !f.filename.includes("/")), "single-song names unchanged");

  const set = buildScopedExportPack(q, "setlist", fmts);
  const folders = new Set(set.filter((f) => f.filename.includes("/")).map((f) => f.filename.split("/")[0]));
  assert.equal(folders.size, 5, "reprise gets its own folder");
  assert.ok(set.some((f) => f.filename === "SETLIST_INDEX.txt"));
  assert.ok([...folders].every((f) => /^\d\d_/.test(f)));
  assert.equal(countScopedExportCues(q, "setlist"), 9);

  const all = buildScopedExportPack(q, "project", fmts);
  assert.equal(new Set(all.filter((f) => f.filename.includes("/")).map((f) => f.filename.split("/")[0])).size, 4);
  assert.equal(countScopedExportCues(q, "project"), 7);

  // per-slot Start TC is baked in (override wins)
  const withOverride = {
    ...q,
    setlists: q.setlists.map((l) =>
      l.id === q.activeSetlistId
        ? { ...l, items: l.items.map((it, i) => (i === 0 ? { ...it, tcStartSecOverride: 3600 } : it)) }
        : l,
    ),
  };
  const entries = exportScopeEntries(withOverride, "setlist");
  assert.equal(entries[0].tcStartSec, 3600);
  assert.equal(entries[0].view.settings.showTcOffsetSec, 3600);
  assert.equal(entries[1].view.settings.showTcOffsetSec, 0);

  // songs without cues in the chosen departments are skipped
  const none = buildScopedExportPack(q, "project", fmts, { departmentIds: ["no-such-dept"] });
  assert.equal(none.length, 0);
}

console.log("test-setlists: ok");
