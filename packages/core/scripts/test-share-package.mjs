/**
 * Smoke test: build → zip bytes round-trip via web zip helpers is covered in
 * web; this script validates core sharePackage build/parse without DOM.
 */
import assert from "node:assert/strict";
import {
  buildSharePackage,
  createCue,
  addSong,
  applyProjectView,
  createProject,
  projectViewForSong,
  parseSharePackage,
  placeCue,
  setProjectMedia,
  SHARE_MEDIA_DIR,
  SHARE_PROJECT_PATH,
  SHARE_README_PATH,
} from "../dist/index.js";

const doc0 = createProject("Share Test Show");
const project0 = projectViewForSong(doc0);
const withMedia = setProjectMedia(project0, {
  id: "m1",
  name: "show-track.wav",
  mimeType: "audio/wav",
  durationSec: 12.5,
});
const cue = createCue({
  id: "c1",
  tAbs: 1.25,
  departmentId: withMedia.departments[0].id,
  cueNoDept: "1",
  label: "Hit",
});
// Same absolute time on a second department (multi-dept place / copy shape)
const cue2 = createCue({
  id: "c2",
  tAbs: 1.25,
  departmentId: withMedia.departments[1].id,
  cueNoDept: "1",
  label: "Hit",
  note: "copied",
});
const project = applyProjectView(doc0, {
  ...withMedia,
  cues: placeCue(placeCue(withMedia.cues, cue), cue2),
});

const fakeWav = new TextEncoder().encode("RIFF....WAVEfmt ");
const packed = buildSharePackage({
  project,
  mediaBytes: fakeWav,
  mediaName: "show-track.wav",
  mediaMimeType: "audio/wav",
});

assert.equal(packed.includedMedia, true);
assert.equal(packed.preferShowMode, true, "Share defaults preferShowMode for SM/desk");
assert.match(packed.filename, /\.socd\.zip$/);
assert.ok(packed.entries.some((e) => e.filename === SHARE_PROJECT_PATH));
assert.ok(packed.entries.some((e) => e.filename === SHARE_README_PATH));
assert.ok(
  packed.entries.some((e) => e.filename.startsWith(SHARE_MEDIA_DIR)),
  "expected media/ entry",
);

const asMap = new Map(
  packed.entries.map((e) => [
    e.filename,
    typeof e.content === "string"
      ? new TextEncoder().encode(e.content)
      : e.content,
  ]),
);

const parsed = parseSharePackage(asMap);
assert.equal(parsed.preferShowMode, true);
assert.equal(parsed.project.name, "Share Test Show");
const parsedView = projectViewForSong(parsed.project);
assert.equal(parsedView.cues.length, 2);
assert.equal(parsedView.cues[0].label, "Hit");
assert.equal(
  parsedView.cues.filter((c) => c.tAbs === 1.25).length,
  2,
  "multi-dept cues at same time persist",
);
assert.ok(
  parsedView.cues.some((c) => c.note === "copied"),
  "copied cue note round-trips",
);
assert.ok(parsed.media, "media should round-trip");
assert.equal(parsed.media.name, "show-track.wav");
assert.deepEqual([...parsed.media.bytes], [...fakeWav]);
assert.ok(
  parsedView.media?.relativePath?.startsWith(SHARE_MEDIA_DIR),
  "relativePath set",
);

// Without media bytes — still valid package; recipient must import audio.
const cuesOnly = buildSharePackage({ project });
assert.equal(cuesOnly.includedMedia, false);
const parsedBare = parseSharePackage(
  new Map(
    cuesOnly.entries.map((e) => [
      e.filename,
      typeof e.content === "string"
        ? new TextEncoder().encode(e.content)
        : e.content,
    ]),
  ),
);
assert.equal(projectViewForSong(parsedBare.project).cues.length, 2);
assert.equal(parsedBare.media, undefined);

// Multi-song package: each song's audio travels under media/ keyed by media id.
{
  let doc = createProject("Two Songs");
  const first = projectViewForSong(doc);
  doc = applyProjectView(
    doc,
    setProjectMedia(first, { id: "mA", name: "a.wav", durationSec: 1 }),
  );
  const added = addSong(doc, { name: "Second" });
  const second = projectViewForSong(added.project, added.song.id);
  doc = applyProjectView(
    added.project,
    setProjectMedia(second, { id: "mB", name: "a.wav", durationSec: 2 }),
  );
  const packedTwo = buildSharePackage({
    project: doc,
    mediaFiles: [
      { mediaId: "mA", bytes: new TextEncoder().encode("AAAA") },
      { mediaId: "mB", bytes: new TextEncoder().encode("BBBB") },
    ],
  });
  assert.equal(
    packedTwo.entries.filter((e) => e.filename.startsWith(SHARE_MEDIA_DIR)).length,
    2,
    "same file name on two songs must not collide",
  );
  const back = parseSharePackage(
    new Map(
      packedTwo.entries.map((e) => [
        e.filename,
        typeof e.content === "string"
          ? new TextEncoder().encode(e.content)
          : e.content,
      ]),
    ),
  );
  assert.equal(back.project.songs.length, 2);
  assert.equal(new TextDecoder().decode(back.mediaFiles.mA.bytes), "AAAA");
  assert.equal(new TextDecoder().decode(back.mediaFiles.mB.bytes), "BBBB");
  assert.equal(back.media, back.mediaFiles[back.project.activeSongId === added.song.id ? "mB" : "mA"]);
}

console.log("test-share-package: ok");
