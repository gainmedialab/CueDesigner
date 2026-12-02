/**
 * Unit checks for Sections track model + cue copy between sections /
 * Option-drag duplicate with relative offsets.
 *   npm run build -w @cuedesigner/core && node packages/core/scripts/test-sections.mjs
 */
import assert from "node:assert/strict";
import {
  copyCuesBetweenSections,
  createCue,
  createProject,
  projectViewForSong,
  applyProjectView,
  createSection,
  cuesInSection,
  deleteSection,
  deserializeProject,
  duplicateCuesWithDelta,
  moveCuesByDelta,
  nextSectionName,
  normalizeSections,
  placeCue,
  serializeProject,
  updateSection,
  upsertSection,
} from "../dist/index.js";

let idSeq = 0;
const idFactory = () => `id-${++idSeq}`;

const project = projectViewForSong(createProject("Sections test"));
assert.deepEqual(project.sections, []);
const [pyro, lighting] = project.departments;
assert.ok(pyro && lighting);

// --- normalize / CRUD ---
{
  const a = createSection({
    id: "s1",
    name: "Intro",
    tStart: 10,
    tEnd: 2,
    color: "#3d8bfd",
  });
  assert.equal(a.tStart, 2);
  assert.equal(a.tEnd, 10);
  assert.equal(a.name, "Intro");
  assert.equal(a.color, "#3d8bfd");

  const tiny = createSection({ id: "s2", tStart: 1, tEnd: 1 });
  assert.ok(tiny.tEnd > tiny.tStart);
  assert.ok(tiny.color.startsWith("#"));

  let sections = normalizeSections([a, tiny, { id: "bad" }, a]);
  assert.equal(sections.length, 2);
  assert.equal(sections[0].id, "s2");

  sections = upsertSection(sections, {
    id: "s3",
    name: "Chorus",
    tStart: 20,
    tEnd: 40,
    color: "#e85d5d",
  });
  assert.equal(sections.length, 3);
  assert.equal(nextSectionName(sections), "Section 1");

  sections = updateSection(sections, "s1", { name: "Verse", color: "#22d3ee" });
  assert.equal(sectionName(sections, "s1"), "Verse");
  assert.equal(sections.find((s) => s.id === "s1")?.color, "#22d3ee");

  // Legacy load without color gets a palette default
  const legacy = normalizeSections([
    { id: "legacy", name: "Old", tStart: 0, tEnd: 5 },
  ]);
  assert.equal(legacy.length, 1);
  assert.ok(legacy[0].color.startsWith("#"));

  sections = deleteSection(sections, "s2");
  assert.equal(sections.length, 2);
}

function sectionName(sections, id) {
  return sections.find((s) => s.id === id)?.name;
}

// --- cues in section + copy between sections ---
idSeq = 0;
{
  let cues = [];
  cues = placeCue(
    cues,
    createCue({
      id: "c1",
      tAbs: 5,
      departmentId: pyro.id,
      cueNoDept: "1",
      label: "Hit A",
    }),
  );
  cues = placeCue(
    cues,
    createCue({
      id: "c2",
      tAbs: 8,
      departmentId: lighting.id,
      cueNoDept: "1",
      label: "Hit B",
      note: "keep",
    }),
  );
  cues = placeCue(
    cues,
    createCue({
      id: "c3",
      tAbs: 15,
      departmentId: pyro.id,
      cueNoDept: "2",
      label: "Outside",
    }),
  );

  const source = createSection({
    id: "src",
    name: "Verse",
    tStart: 4,
    tEnd: 10,
  });
  const target = createSection({
    id: "dst",
    name: "Chorus",
    tStart: 30,
    tEnd: 50,
  });

  const inside = cuesInSection(cues, source);
  assert.equal(inside.length, 2);

  const { cues: next, createdIds } = copyCuesBetweenSections(cues, {
    sourceSection: source,
    targetSection: target,
    idFactory,
  });
  assert.equal(createdIds.length, 2);
  assert.equal(next.length, 5);

  const copies = next.filter((c) => createdIds.includes(c.id));
  const byLabel = Object.fromEntries(copies.map((c) => [c.label, c]));
  assert.equal(byLabel["Hit A"].tAbs, 31); // 30 + (5-4)
  assert.equal(byLabel["Hit B"].tAbs, 34); // 30 + (8-4)
  assert.equal(byLabel["Hit B"].departmentId, lighting.id);
  assert.equal(byLabel["Hit B"].note, "keep");
  // New per-dept numbers
  assert.equal(byLabel["Hit A"].cueNoDept, "3");
  assert.equal(byLabel["Hit B"].cueNoDept, "2");
}

// Filtered copy (selected cues only)
idSeq = 0;
{
  let cues = placeCue(
    [],
    createCue({
      id: "only",
      tAbs: 5,
      departmentId: pyro.id,
      cueNoDept: "1",
      label: "Keep",
    }),
  );
  cues = placeCue(
    cues,
    createCue({
      id: "skip",
      tAbs: 6,
      departmentId: pyro.id,
      cueNoDept: "2",
      label: "Skip",
    }),
  );
  const source = createSection({ id: "s", name: "A", tStart: 0, tEnd: 10 });
  const target = createSection({ id: "t", name: "B", tStart: 100, tEnd: 110 });
  const { createdIds, cues: next } = copyCuesBetweenSections(cues, {
    sourceSection: source,
    targetSection: target,
    idFactory,
    sourceCueIds: ["only"],
  });
  assert.equal(createdIds.length, 1);
  assert.equal(next.find((c) => c.id === createdIds[0]).label, "Keep");
  assert.equal(next.find((c) => c.id === createdIds[0]).tAbs, 105);
}

// Lighting-only multi-cue copy (regression: all cues + relative offsets + numbering)
idSeq = 0;
{
  let cues = [];
  const offsets = [1, 4, 9, 14];
  for (let i = 0; i < offsets.length; i++) {
    cues = placeCue(
      cues,
      createCue({
        id: `L${i}`,
        tAbs: offsets[i],
        departmentId: lighting.id,
        cueNoDept: String(i + 1),
        label: `Light ${i + 1}`,
      }),
    );
  }
  // Distractor on Pyro — must not be copied when filtering by Lighting
  cues = placeCue(
    cues,
    createCue({
      id: "P0",
      tAbs: 2,
      departmentId: pyro.id,
      cueNoDept: "1",
      label: "Pyro ignore",
    }),
  );
  const source = createSection({
    id: "srcL",
    name: "Verse",
    tStart: 0,
    tEnd: 20,
  });
  const target = createSection({
    id: "dstL",
    name: "Chorus",
    tStart: 50,
    tEnd: 80,
  });

  // Simulate leftover single-cue selection (last Lighting cue) — when
  // sourceCueIds is omitted, ALL Lighting cues still copy with offsets.
  const { cues: next, createdIds } = copyCuesBetweenSections(cues, {
    sourceSection: source,
    targetSection: target,
    idFactory,
    departmentIds: [lighting.id],
  });
  assert.equal(createdIds.length, 4);
  const copies = next
    .filter((c) => createdIds.includes(c.id))
    .sort((a, b) => a.tAbs - b.tAbs);
  assert.deepEqual(
    copies.map((c) => c.tAbs),
    offsets.map((o) => 50 + o),
  );
  assert.ok(copies.every((c) => c.departmentId === lighting.id));
  // Relative gaps preserved
  assert.equal(copies[1].tAbs - copies[0].tAbs, 3);
  assert.equal(copies[2].tAbs - copies[0].tAbs, 8);
  // Per-dept numbering continues from existing Lighting max (4) → 5..8
  assert.deepEqual(
    copies.map((c) => c.cueNoDept),
    ["5", "6", "7", "8"],
  );
  // Pyro distractor unchanged / not copied
  assert.equal(next.filter((c) => c.departmentId === pyro.id).length, 1);
}

// --- duplicateCuesWithDelta (Option-drag) ---
idSeq = 0;
{
  let cues = placeCue(
    [],
    createCue({
      id: "a",
      tAbs: 10,
      departmentId: pyro.id,
      cueNoDept: "1",
      label: "A",
    }),
  );
  cues = placeCue(
    cues,
    createCue({
      id: "b",
      tAbs: 12.5,
      departmentId: lighting.id,
      cueNoDept: "1",
      label: "B",
    }),
  );
  const { cues: next, createdIds } = duplicateCuesWithDelta(cues, {
    sourceCueIds: ["a", "b"],
    deltaT: 20,
    idFactory,
  });
  assert.equal(createdIds.length, 2);
  const copies = next.filter((c) => createdIds.includes(c.id));
  assert.deepEqual(
    copies.map((c) => c.tAbs).sort((x, y) => x - y),
    [30, 32.5],
  );
  // Relative gap preserved
  assert.equal(copies[1].tAbs - copies[0].tAbs, 2.5);
}

// --- moveCuesByDelta ---
{
  let cues = placeCue(
    [],
    createCue({
      id: "a",
      tAbs: 10,
      departmentId: pyro.id,
      cueNoDept: "1",
      label: "A",
    }),
  );
  cues = placeCue(
    cues,
    createCue({
      id: "b",
      tAbs: 14,
      departmentId: pyro.id,
      cueNoDept: "2",
      label: "B",
    }),
  );
  cues = moveCuesByDelta(cues, { cueIds: ["a", "b"], deltaT: -3 });
  assert.equal(cues.find((c) => c.id === "a").tAbs, 7);
  assert.equal(cues.find((c) => c.id === "b").tAbs, 11);
}

// --- persist round-trip (legacy missing sections → []) ---
{
  const doc = createProject("Persist");
  const p = {
    ...projectViewForSong(doc),
    sections: [
      createSection({ id: "sec", name: "Bridge", tStart: 1, tEnd: 8 }),
    ],
  };
  const json = serializeProject(applyProjectView(doc, p));
  const loaded = projectViewForSong(deserializeProject(json).project);
  assert.equal(loaded.sections.length, 1);
  assert.equal(loaded.sections[0].name, "Bridge");

  const legacy = JSON.parse(serializeProject(createProject("Legacy")));
  delete legacy.project.songs[0].sections;
  const legacyLoaded = projectViewForSong(
    deserializeProject(JSON.stringify(legacy)).project,
  );
  assert.deepEqual(legacyLoaded.sections, []);
}

console.log(
  JSON.stringify({
    ok: true,
    normalize: true,
    copyBetweenSections: true,
    filteredCopy: true,
    lightingDeptCopy: true,
    duplicateWithDelta: true,
    moveByDelta: true,
    persist: true,
  }),
);
