/**
 * Phase A: multi-song schema v2 — lossless v1 → v2 migration, song / setlist
 * accessors, projectViewForSong round-trip, media file naming.
 */
import assert from "node:assert/strict";
import {
  PROJECT_SCHEMA_VERSION,
  activeSlotIndex,
  addSong,
  applyProjectView,
  createCue,
  createProject,
  defaultSettings,
  deleteSong,
  deserializeProject,
  ensureMediaFileNames,
  getActiveSetlist,
  getActiveSong,
  mediaFolderNameForProject,
  placeCue,
  projectViewForSong,
  renameSong,
  serializeProject,
  setActiveSetlist,
  setActiveSong,
  setlistSlots,
  songSwitcherLabel,
  stepActiveSong,
  updateSettings,
} from "../dist/index.js";

assert.equal(PROJECT_SCHEMA_VERSION, 2);

// ── v1 fixture (what alpha.13 wrote) ────────────────────────────────
const v1Cue = {
  id: "c1",
  tAbs: 12.5,
  departmentId: "d-light",
  cueNoDept: "5.1",
  ordinalGlobal: 1,
  label: "Strobe",
  note: "hit",
  fadeSec: 0.4,
  fields: { x: 1 },
  console: {
    actions: [{ id: "a1", kind: "osc", address: "/ch/1/fdr", args: [0.5] }],
  },
};
const v1 = {
  project: {
    schemaVersion: 1,
    id: "proj-1",
    name: "Tour",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    settings: {
      bpm: 100,
      tempoMap: [
        { tAbs: 0.5, bpm: 100 },
        { tAbs: 16, bpm: 140 },
      ],
      tempoGeometry: "cubase",
      timeSignature: [3, 4],
      downbeatOffsetSec: 0.5,
      gridResolution: "1/8",
      snapEnabled: false,
      timelineZoom: 4,
      metronomeEnabled: true,
      metronomeVolume: 0.8,
      fps: "29.97 DF",
      showTcOffsetSec: 7200,
    },
    departments: [{ id: "d-light", name: "Lighting", color: "#fff" }],
    cues: [v1Cue],
    sections: [
      { id: "s1", name: "Verse", tStart: 1, tEnd: 9, color: "#ff0000" },
    ],
    media: {
      id: "media-1",
      name: "Neon Skyline.wav",
      mimeType: "audio/wav",
      durationSec: 180.25,
    },
    consoleTarget: { kind: "wing", host: "10.0.0.5", port: 2223, dryRun: false },
  },
  mediaDataUrl: "data:audio/wav;base64,AAAA",
  preferShowMode: false,
};

{
  const file = deserializeProject(JSON.stringify(v1));
  const p = file.project;
  assert.equal(p.schemaVersion, 2);
  assert.equal(p.id, "proj-1");
  assert.equal(p.name, "Tour");
  assert.equal(p.songs.length, 1);
  assert.equal(p.setlists.length, 1);
  assert.equal(p.setlists[0].name, "Default Setlist");
  assert.equal(p.setlists[0].items.length, 1);
  assert.equal(p.setlists[0].items[0].songId, p.songs[0].id);
  assert.equal(p.activeSongId, p.songs[0].id);
  assert.equal(p.activeSetlistId, p.setlists[0].id);

  // Project-level stays project-level
  assert.equal(p.settings.fps, "29.97 DF");
  assert.equal(p.settings.gridResolution, "1/8");
  assert.equal(p.settings.snapEnabled, false);
  assert.equal(p.settings.metronomeEnabled, true);
  assert.equal(p.settings.metronomeVolume, 0.8);
  assert.equal(p.departments.length, 1);
  assert.equal(p.consoleTarget.kind, "wing");
  assert.equal(p.consoleTarget.host, "10.0.0.5");
  assert.equal(file.preferShowMode, false);

  // Phase A preference defaults
  assert.equal(p.settings.tcAutoSelect, true);
  assert.equal(p.settings.tcMatchScope, "activeSetlist");
  assert.equal(p.settings.audioWhileChase, "chaseOnly");
  assert.equal(p.settings.songEndBehavior, "stop");

  // Song-level: lossless
  const song = p.songs[0];
  assert.equal(song.name, "Neon Skyline");
  assert.deepEqual(song.media, v1.project.media);
  assert.deepEqual(song.cues, [v1Cue]);
  assert.equal(song.sections.length, 1);
  assert.equal(song.sections[0].name, "Verse");
  assert.equal(song.timing.bpm, 100);
  assert.deepEqual(song.timing.tempoMap, [
    { tAbs: 0.5, bpm: 100 },
    { tAbs: 16, bpm: 140 },
  ]);
  assert.deepEqual(song.timing.timeSignature, [3, 4]);
  assert.equal(song.timing.downbeatOffsetSec, 0.5);
  assert.equal(song.timing.timelineZoom, 4);
  assert.equal(song.timecode.tcStartSec, 7200);

  // Legacy single embed is re-keyed by the song's media id
  assert.deepEqual(file.mediaDataUrls, { "media-1": v1.mediaDataUrl });

  // The v1-shaped view is identical to what alpha.13 code saw
  const view = projectViewForSong(p);
  assert.equal(view.cues[0], song.cues[0]);
  assert.equal(view.media.id, "media-1");
  assert.equal(view.settings.showTcOffsetSec, 7200);
  assert.equal(view.settings.bpm, 100);
  assert.equal(view.settings.fps, "29.97 DF");
  assert.equal(view.songName, "Neon Skyline");

  // v2 round-trip is stable
  const again = deserializeProject(serializeProject(p, file.mediaDataUrls));
  assert.deepEqual(again.project, p);
  assert.deepEqual(again.mediaDataUrls, file.mediaDataUrls);
}

// v1 without media: song takes the project name
{
  const bare = structuredClone(v1);
  bare.project.media = null;
  delete bare.mediaDataUrl;
  const p = deserializeProject(JSON.stringify(bare)).project;
  assert.equal(p.songs[0].name, "Tour");
  assert.equal(p.songs[0].media, null);
}

// Bare (unwrapped) v1 project and unsupported versions
{
  const p = deserializeProject(JSON.stringify(v1.project)).project;
  assert.equal(p.songs.length, 1);
  assert.throws(
    () => deserializeProject(JSON.stringify({ project: { ...v1.project, schemaVersion: 99 } })),
    /Unsupported schema version/,
  );
}

// ── Song accessors ──────────────────────────────────────────────────
{
  let p = createProject("Show");
  assert.equal(p.schemaVersion, 2);
  assert.equal(p.songs.length, 1);
  assert.equal(getActiveSetlist(p).name, "Default Setlist");
  assert.deepEqual(songSwitcherLabel(p), { slot: 1, total: 1, title: "Song 1" });
  const firstId = p.activeSongId;

  const a = addSong(p, { name: "Second" });
  p = a.project;
  assert.equal(p.songs.length, 2);
  assert.equal(p.activeSongId, a.song.id, "new song becomes active");
  const b = addSong(p);
  p = b.project;
  assert.equal(b.song.name, "Song 3");
  assert.deepEqual(
    setlistSlots(p).map((s) => s.song.name),
    ["Song 1", "Second", "Song 3"],
  );
  assert.equal(activeSlotIndex(p), 2);

  // Insert after active song
  p = setActiveSong(p, firstId);
  const c = addSong(p, { name: "Inserted" });
  p = c.project;
  assert.deepEqual(
    setlistSlots(p).map((s) => s.song.name),
    ["Song 1", "Inserted", "Second", "Song 3"],
  );

  // Stepping clamps at both ends
  p = setActiveSong(p, firstId);
  assert.equal(stepActiveSong(p, -1).activeSongId, firstId);
  p = stepActiveSong(p, 1);
  assert.equal(getActiveSong(p).name, "Inserted");
  p = stepActiveSong(p, 99);
  assert.equal(getActiveSong(p).name, "Song 3");
  assert.equal(songSwitcherLabel(p).slot, 4);
  assert.equal(setActiveSong(p, "nope"), p);

  // Rename
  p = renameSong(p, firstId, "  Opener ");
  assert.equal(p.songs[0].name, "Opener");
  assert.equal(renameSong(p, firstId, "   "), p, "blank names are ignored");

  // Delete the active song → neighbour takes over; setlists forget it
  p = setActiveSong(p, p.songs[1].id);
  const doomed = p.activeSongId;
  p = deleteSong(p, doomed);
  assert.equal(p.songs.length, 3);
  assert.ok(p.songs.every((s) => s.id !== doomed));
  assert.ok(getActiveSetlist(p).items.every((it) => it.songId !== doomed));
  assert.notEqual(p.activeSongId, doomed);

  // Last remaining song can never be deleted
  let solo = createProject("Solo");
  assert.equal(deleteSong(solo, solo.activeSongId), solo);
}

// Same song twice in a setlist (reprise) keeps both slots
{
  let p = createProject("Reprise");
  const id = p.activeSongId;
  const list = p.setlists[0];
  p = {
    ...p,
    setlists: [
      {
        ...list,
        items: [
          ...list.items,
          { itemId: "reprise", songId: id, tcStartSecOverride: 5400 },
        ],
      },
    ],
  };
  const slots = setlistSlots(p);
  assert.equal(slots.length, 2);
  assert.equal(slots[0].tcStartSec, 0);
  assert.equal(slots[1].tcStartSec, 5400, "per-item TC override wins");
  const back = deserializeProject(serializeProject(p)).project;
  assert.equal(back.setlists[0].items[1].tcStartSecOverride, 5400);
  const trimmed = deleteSong(addSong(back).project, id);
  assert.ok(
    trimmed.setlists[0].items.every((it) => it.songId !== id),
    "deleting a song removes every slot that references it",
  );
}

// Switching setlists keeps the active song when it is a member, else slot 1
{
  let p = createProject("Lists");
  const s1 = p.activeSongId;
  p = addSong(p, { name: "B" }).project;
  const s2 = p.activeSongId;
  p = {
    ...p,
    setlists: [
      ...p.setlists,
      {
        id: "short",
        name: "Short",
        updatedAt: p.updatedAt,
        items: [{ itemId: "i1", songId: s1 }],
      },
    ],
  };
  assert.equal(setActiveSetlist(p, "short").activeSongId, s1);
  assert.equal(setActiveSetlist(setActiveSong(p, s1), "short").activeSongId, s1);
  assert.equal(setActiveSetlist(p, "missing"), p);
  assert.equal(p.activeSongId, s2);
}

// ── View adapter: edits land on the active song only ────────────────
{
  let doc = createProject("Views");
  const first = doc.activeSongId;
  const dept = doc.departments[0].id;

  let view = projectViewForSong(doc);
  view = {
    ...view,
    cues: placeCue(
      view.cues,
      createCue({ id: "k1", tAbs: 3, departmentId: dept, cueNoDept: "1", label: "A" }),
    ),
  };
  view = updateSettings(view, { bpm: 90, showTcOffsetSec: 3600, fps: "30" });
  doc = applyProjectView(doc, view);

  const added = addSong(doc, { name: "Two" });
  doc = added.project;
  const second = added.song.id;
  assert.equal(doc.songs.find((s) => s.id === second).cues.length, 0);
  assert.equal(doc.songs.find((s) => s.id === second).timing.bpm, 120);

  let v2 = projectViewForSong(doc, second);
  assert.equal(v2.cues.length, 0);
  assert.equal(v2.settings.bpm, 120);
  assert.equal(v2.settings.showTcOffsetSec, 0);
  assert.equal(v2.settings.fps, "30", "fps is project-wide");
  v2 = updateSettings(v2, { bpm: 150, showTcOffsetSec: 7200, metronomeEnabled: true });
  doc = applyProjectView(doc, v2);

  const s1 = doc.songs.find((s) => s.id === first);
  const s2 = doc.songs.find((s) => s.id === second);
  assert.equal(s1.cues.length, 1);
  assert.equal(s1.timing.bpm, 90);
  assert.equal(s1.timecode.tcStartSec, 3600);
  assert.equal(s2.timing.bpm, 150);
  assert.equal(s2.timecode.tcStartSec, 7200);
  assert.equal(doc.settings.metronomeEnabled, true, "metronome is project-wide");

  // Identity is preserved when nothing changed (keeps React effects quiet)
  const same = projectViewForSong(doc, second);
  assert.equal(applyProjectView(doc, same), doc);
  assert.equal(projectViewForSong(doc, second).settings, same.settings);

  // Cue edits don't churn the settings object
  const cueEdit = { ...same, cues: placeCue(same.cues, createCue({ id: "k2", tAbs: 1, departmentId: dept, cueNoDept: "1", label: "B" })) };
  const doc2 = applyProjectView(doc, cueEdit);
  assert.equal(projectViewForSong(doc2, second).settings, same.settings);
  assert.equal(doc2.songs.find((s) => s.id === first), s1, "other songs untouched");

  // Unknown song id → no-op
  assert.equal(applyProjectView(doc, { ...same, songId: "ghost" }), doc);
}

// ── Media folder helpers ────────────────────────────────────────────
{
  assert.equal(mediaFolderNameForProject("/shows/My Tour.socd"), "My_Tour_Media");
  assert.equal(mediaFolderNameForProject("C:\\x\\a.cueproj.json"), "a_Media");
  assert.equal(mediaFolderNameForProject(""), "show_Media");

  let p = createProject("Media");
  const media = (id, name) => ({ id, name, durationSec: 1 });
  p = {
    ...p,
    songs: [{ ...p.songs[0], media: media("aaaaaa111", "Track.wav") }],
  };
  p = addSong(p, { name: "B" }).project;
  p = {
    ...p,
    songs: p.songs.map((s, i) =>
      i === 1 ? { ...s, media: media("bbbbbb222", "track.wav") } : s,
    ),
  };
  const named = ensureMediaFileNames(p);
  assert.equal(named.songs[0].media.file, "Track.wav");
  assert.notEqual(
    named.songs[1].media.file.toLowerCase(),
    "track.wav",
    "case-insensitive collisions are disambiguated",
  );
  assert.equal(ensureMediaFileNames(named), named, "idempotent");
  const hostile = ensureMediaFileNames({
    ...p,
    songs: [{ ...p.songs[0], media: media("x", "../../etc/passwd") }],
  });
  assert.equal(hostile.songs[0].media.file, "passwd");
}

// ── v2 normalization repairs dangling references ────────────────────
{
  const p = createProject("Repair");
  const json = JSON.parse(serializeProject(p));
  json.project.setlists[0].items.push({ itemId: "dangling", songId: "gone" });
  json.project.activeSongId = "gone";
  json.project.activeSetlistId = "gone";
  const fixed = deserializeProject(JSON.stringify(json)).project;
  assert.equal(fixed.setlists[0].items.length, 1);
  assert.equal(fixed.activeSongId, fixed.songs[0].id);
  assert.equal(fixed.activeSetlistId, fixed.setlists[0].id);

  json.project.setlists = [];
  const empty = deserializeProject(JSON.stringify(json)).project;
  assert.equal(empty.setlists.length, 1);
  assert.equal(empty.setlists[0].items.length, empty.songs.length);

  // Preference defaults survive unknown values
  const prefs = defaultSettings();
  json.project.settings.songEndBehavior = "bogus";
  assert.equal(
    deserializeProject(JSON.stringify(json)).project.settings.songEndBehavior,
    prefs.songEndBehavior,
  );
}

console.log("test-songs: ok");
