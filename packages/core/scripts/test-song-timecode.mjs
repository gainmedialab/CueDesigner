/**
 * Phase C: Song Timecode Map — windows, validation, pure matcher, stability
 * gate, DF/NDF conversion, slot overrides, auto-space.
 */
import assert from "node:assert/strict";
import {
  SongTcSelector,
  TC_SELECT_STABLE_FRAMES,
  activeSlotIndex,
  addSong,
  addSongToSetlist,
  applyProjectView,
  autoSpaceSongStarts,
  clearSlotStartOverride,
  createCue,
  createProject,
  deserializeProject,
  getActiveSetlist,
  matchSongForTc,
  parseTimecode,
  placeCue,
  projectViewForSong,
  serializeProject,
  setActiveSong,
  setSlotStartTc,
  setSongTcEnd,
  setSongTcPreRoll,
  setSongTcTrigger,
  setTcPrefs,
  setlistSlots,
  setlistTcWindows,
  songTcEnd,
  songTcIssues,
  songTcWindows,
  syncFrameToShowSeconds,
  updateSettings,
} from "../dist/index.js";

function build(n = 3) {
  let p = createProject("Tour");
  const ids = [p.songs[0].id];
  for (let i = 1; i < n; i += 1) {
    const r = addSong(p, { name: `Song ${i + 1}` });
    p = r.project;
    ids.push(r.song.id);
  }
  // give every song 10 s of cues so the derived end is 15 s
  for (const id of ids) {
    const view = projectViewForSong(p, id);
    const cues = placeCue(
      view.cues,
      createCue({ id: `${id}-c`, tAbs: 10, departmentId: p.departments[0].id, cueNoDept: "1" }),
    );
    p = applyProjectView(p, { ...view, cues });
  }
  return { p, ids };
}

const { p: base, ids } = build();

// ── derived end ─────────────────────────────────────────────────────
{
  const s = base.songs[0];
  assert.deepEqual(songTcEnd(s, 100), { endSec: 115, derived: true });
  const longAudio = { ...s, media: { id: "m", name: "a.wav", durationSec: 200 } };
  assert.equal(songTcEnd(longAudio, 0).endSec, 200);
  const explicit = { ...s, timecode: { ...s.timecode, tcEndSec: 50 } };
  assert.deepEqual(songTcEnd(explicit, 0), { endSec: 50, derived: false });
  assert.equal(songTcEnd({ ...s, timecode: { ...s.timecode, tcEndSec: 5 } }, 10).derived, true, "end before start ignored");
}

// ── auto-space + windows ────────────────────────────────────────────
let p = autoSpaceSongStarts(base);
{
  const w = setlistTcWindows(p);
  assert.deepEqual(w.map((x) => x.startSec), [3600, 7200, 10800]);
  assert.deepEqual(w.map((x) => x.slot), [1, 2, 3]);
  assert.equal(songTcIssues(w).length, 0);
}

// ── overlap + pre-roll validation ───────────────────────────────────
{
  const overlap = setSlotStartTc(p, getActiveSetlist(p).items[1].itemId, 3605);
  const issues = songTcIssues(setlistTcWindows(overlap));
  assert.ok(issues.some((i) => i.kind === "overlap" && i.itemId === getActiveSetlist(p).items[0].itemId));
  assert.ok(issues.some((i) => i.kind === "overlap" && i.withSlot === 1));
  // a disabled song never conflicts
  const off = setSongTcTrigger(overlap, ids[1], false);
  assert.equal(songTcIssues(setlistTcWindows(off)).length, 0);
  // pre-roll reaching into the previous song
  const pre = setSongTcPreRoll(setSlotStartTc(p, getActiveSetlist(p).items[1].itemId, 3620), ids[1], 10);
  const pi = songTcIssues(setlistTcWindows(pre));
  assert.ok(pi.some((i) => i.kind === "preroll" && i.itemId === getActiveSetlist(p).items[1].itemId), JSON.stringify(pi));
  // new project: all songs at 0 → overlaps flagged
  assert.ok(songTcIssues(setlistTcWindows(base)).length > 0);
}

// ── matcher ─────────────────────────────────────────────────────────
const W = setlistTcWindows(setSongTcPreRoll(p, ids[1], 5));
{
  assert.equal(matchSongForTc(W, 3600).window.songId, ids[0]);
  assert.equal(matchSongForTc(W, 3600).phase, "in");
  assert.equal(matchSongForTc(W, 3612.5).entryTAbs, 12.5);
  // gap between songs → dead air
  assert.equal(matchSongForTc(W, 3700), null);
  assert.equal(matchSongForTc(W, 0), null);
  assert.equal(matchSongForTc(W, 7200 - 5.5), null, "before pre-roll");
  // pre-roll selects upcoming song and holds tAbs 0
  const pre = matchSongForTc(W, 7197);
  assert.equal(pre.phase, "preroll");
  assert.equal(pre.window.songId, ids[1]);
  assert.equal(pre.entryTAbs, 0);
  assert.ok(Math.abs(pre.preRollRemainingSec - 3) < 1e-9);
  // exclusive end
  assert.equal(matchSongForTc(W, 3615), null);
  assert.equal(matchSongForTc(W, 3614.999).window.songId, ids[0]);
  assert.equal(matchSongForTc(W, NaN), null);
}

// overlap tie-breaking + hysteresis
{
  let q = setSlotStartTc(p, getActiveSetlist(p).items[1].itemId, 3605); // 2 overlaps 1 in [3605,3615)
  const w = setlistTcWindows(q);
  assert.equal(matchSongForTc(w, 3606).window.songId, ids[1], "closest start ≤ t wins");
  assert.equal(matchSongForTc(w, 3606, w[0].itemId).window.songId, ids[0], "active song stays while it matches");
  assert.equal(matchSongForTc(w, 3616, w[0].itemId).window.songId, ids[1], "leaves once its range ends");
  // exact ties → earliest slot
  q = setSlotStartTc(setSlotStartTc(p, getActiveSetlist(p).items[1].itemId, 3600), getActiveSetlist(p).items[2].itemId, 3600);
  assert.equal(matchSongForTc(setlistTcWindows(q), 3601).window.slot, 1);
  // trigger disabled songs are ignored
  const off = setlistTcWindows(setSongTcTrigger(p, ids[0], false));
  assert.equal(matchSongForTc(off, 3601), null);
}

// ── scope: allSongs includes pool songs outside the setlist ─────────
{
  const extra = addSong(p, { name: "Pool", addToActiveSetlist: false, tcStartSec: 20000 });
  const q = extra.project;
  assert.equal(songTcWindows(q, "activeSetlist").length, 3);
  const all = songTcWindows(q, "allSongs");
  assert.equal(all.length, 4);
  assert.equal(all[3].itemId, `song:${extra.song.id}`);
  assert.equal(matchSongForTc(songTcWindows(q, "activeSetlist"), 20001), null);
  assert.equal(matchSongForTc(all, 20001).window.songId, extra.song.id);
  assert.equal(songTcWindows(setTcPrefs(q, { tcMatchScope: "allSongs" })).length, 4, "default scope comes from settings");
}

// ── stability gate ──────────────────────────────────────────────────
{
  assert.equal(TC_SELECT_STABLE_FRAMES, 3);
  const cur = W[0].itemId;
  const sel = new SongTcSelector();
  assert.equal(sel.update(W, 3601, cur).kind, "stay");
  // jump into song 2 needs 3 consecutive frames
  assert.equal(sel.update(W, 7201, cur).kind, "pending");
  assert.equal(sel.update(W, 7201.04, cur).kind, "pending");
  const sw = sel.update(W, 7201.08, cur);
  assert.equal(sw.kind, "switch");
  assert.equal(sw.match.window.songId, ids[1]);
  // a glitch frame resets the count
  assert.equal(sel.update(W, 7201, cur).kind, "pending");
  assert.equal(sel.update(W, 3601, cur).kind, "stay");
  assert.equal(sel.update(W, 7201, cur).frames ?? 1, 1);
  assert.equal(sel.update(W, 7201, cur).kind, "pending");
  assert.equal(sel.update(W, 9999, cur).kind, "none");
  assert.equal(sel.update(W, 7201, cur).kind, "pending");
  assert.equal(sel.update(W, 7201, cur).kind, "pending");
  assert.equal(sel.update(W, 7201, cur).kind, "switch");
  // two alternating targets never switch
  const flap = new SongTcSelector();
  for (let i = 0; i < 12; i += 1) {
    const d = flap.update(W, i % 2 ? 7201 : 10801, cur);
    assert.notEqual(d.kind, "switch");
  }
  // already on the target → stay, never switch
  assert.equal(new SongTcSelector().update(W, 7201, W[1].itemId).kind, "stay");
  // custom gate
  assert.equal(new SongTcSelector(1).update(W, 7201, cur).kind, "switch");
}

// ── drop-frame / non-drop conversion feeds the matcher ──────────────
for (const fps of ["25", "30", "29.97 NDF", "29.97 DF", "23.976"]) {
  let q = updateSettings(projectViewForSong(base), { fps });
  q = applyProjectView(base, q);
  const start = parseTimecode("01:00:00:00".replace(/:(\d\d)$/, fps.includes("DF") ? ";$1" : ":$1"), fps);
  assert.ok(start != null, fps);
  q = setSlotStartTc(q, getActiveSetlist(q).items[0].itemId, start);
  q = setSlotStartTc(q, getActiveSetlist(q).items[1].itemId, start + 3600);
  q = setSlotStartTc(q, getActiveSetlist(q).items[2].itemId, start + 7200);
  const w = setlistTcWindows(q);
  const frame = (h, m, s, f) => ({ hours: h, minutes: m, seconds: s, frames: f, fpsLabel: fps, dropFrame: fps.includes("DF") });
  const at = syncFrameToShowSeconds(frame(1, 0, 0, fps.includes("DF") ? 2 : 0), fps);
  assert.equal(matchSongForTc(w, at).window.slot, 1, `${fps} first frame of song 1`);
  const before = syncFrameToShowSeconds(frame(0, 59, 59, 0), fps);
  assert.equal(matchSongForTc(w, before), null, `${fps} before song 1`);
  const s2 = syncFrameToShowSeconds(frame(1, 0, 3, 0), fps);
  assert.ok(matchSongForTc(w, s2) === null || matchSongForTc(w, s2).window.slot === 1, fps);
}
{
  // DF skips frame numbers 00/01 at the top of non-tenth minutes: 00:01:00;02 is the first frame of minute 1.
  const df = syncFrameToShowSeconds({ hours: 0, minutes: 1, seconds: 0, frames: 2, fpsLabel: "29.97 DF", dropFrame: true }, "29.97 DF");
  const ndf = syncFrameToShowSeconds({ hours: 0, minutes: 1, seconds: 0, frames: 2, fpsLabel: "29.97 NDF", dropFrame: false }, "29.97 NDF");
  assert.ok(Math.abs(df - 1800 / (30000 / 1001)) < 1e-3, `df=${df}`);
  assert.ok(Math.abs(ndf - 1802 / (30000 / 1001)) < 1e-3, `ndf=${ndf}`);
}

// ── slot overrides / reprise ────────────────────────────────────────
{
  let q = autoSpaceSongStarts(base);
  const first = getActiveSetlist(q).items[0];
  const rep = addSongToSetlist(q, first.songId);
  q = rep.project;
  // reprise slot needs its own TC → override
  q = setSlotStartTc(q, rep.item.itemId, 20000);
  assert.equal(getActiveSetlist(q).items.at(-1).tcStartSecOverride, 20000);
  assert.equal(q.songs.find((s) => s.id === first.songId).timecode.tcStartSec, 3600, "song start untouched");
  const w = setlistTcWindows(q);
  assert.equal(w.at(-1).startSec, 20000);
  assert.ok(w.at(-1).overridden && w.at(-1).reprise && w[0].reprise);
  assert.equal(matchSongForTc(w, 20003).window.itemId, rep.item.itemId);
  assert.equal(matchSongForTc(w, 3601).window.itemId, first.itemId);
  // active slot's view reflects the override; editing the view edits the override
  const onRep = setActiveSong(q, first.songId, rep.item.itemId);
  assert.equal(activeSlotIndex(onRep), 3);
  const view = projectViewForSong(onRep);
  assert.equal(view.settings.showTcOffsetSec, 20000);
  const edited = applyProjectView(onRep, updateSettings(view, { showTcOffsetSec: 21000 }));
  assert.equal(getActiveSetlist(edited).items.at(-1).tcStartSecOverride, 21000);
  assert.equal(edited.songs.find((s) => s.id === first.songId).timecode.tcStartSec, 3600);
  // first slot of the same song still shows the song's own TC
  const onFirst = setActiveSong(q, first.songId, first.itemId);
  assert.equal(projectViewForSong(onFirst).settings.showTcOffsetSec, 3600);
  // clear override
  const cleared = clearSlotStartOverride(q, rep.item.itemId);
  assert.equal(setlistTcWindows(cleared).at(-1).startSec, 3600);
  assert.equal(clearSlotStartOverride(cleared, rep.item.itemId), cleared);
  // autospace with a reprise: later pass gets an override
  const sp = autoSpaceSongStarts(q);
  assert.deepEqual(setlistTcWindows(sp).map((x) => x.startSec), [3600, 7200, 10800, 14400]);
  // single-use slot edit changes the song and removes any override
  const single = setSlotStartTc(autoSpaceSongStarts(base), getActiveSetlist(base).items[1].itemId, 500);
  assert.equal(single.songs[1].timecode.tcStartSec, 500);
}

// ── prefs / explicit end / persistence ──────────────────────────────
{
  let q = autoSpaceSongStarts(base);
  q = setSongTcEnd(q, ids[0], 3700);
  q = setSongTcPreRoll(q, ids[0], 5);
  q = setSongTcTrigger(q, ids[2], false);
  q = setTcPrefs(q, { tcAutoSelect: false, tcMatchScope: "allSongs" });
  assert.equal(setTcPrefs(q, { tcAutoSelect: false }), q);
  const back = deserializeProject(serializeProject(q)).project;
  assert.equal(back.songs[0].timecode.tcEndSec, 3700);
  assert.equal(back.songs[0].timecode.tcPreRollSec, 5);
  assert.equal(back.songs[2].timecode.tcTriggerEnabled, false);
  assert.equal(back.settings.tcAutoSelect, false);
  assert.equal(back.settings.tcMatchScope, "allSongs");
  assert.equal(setlistTcWindows(back)[0].endSec, 3700);
  assert.equal(setSongTcEnd(q, ids[0], null).songs[0].timecode.tcEndSec, undefined);
  assert.equal(setSongTcPreRoll(q, ids[0], 0).songs[0].timecode.tcPreRollSec, undefined);
}

console.log("test-song-timecode: ok");
