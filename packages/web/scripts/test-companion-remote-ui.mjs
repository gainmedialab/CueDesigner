/**
 * Static smoke for D5 Companion Remote: Window menu placement, explicit start,
 * per-machine settings, shared transport path, desktop-only copy.
 *   node packages/web/scripts/test-companion-remote-ui.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const between = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `${from} … ${to}`);
  return text.slice(start, end);
};

const app = read("packages/web/src/App.tsx");
assert.match(
  between(app, 'id="topbar-window-menu"', "</ul>"),
  /data-testid="window-companion-remote"/,
);
assert.doesNotMatch(
  between(app, 'id="topbar-file-menu"', "</ul>"),
  /openCompanionRemoteFromMenu/,
);
assert.match(app, /case "companion-remote"/);

// Only the Start button starts it. Not mount, not saved settings, not a project.
assert.equal(app.split("startCompanionRemote").length, 2);
assert.match(
  between(app, "<CompanionRemotePanel", "/>"),
  /onStart=\{\(\) => \{\s*void window\.cueDesktop\s*\?\.startCompanionRemote/,
);
assert.doesNotMatch(
  read("packages/web/src/companionRemotePrefs.ts"),
  /listening:|enabled/,
);
for (const file of ["types.ts", "project.ts", "persist.ts", "song.ts"]) {
  assert.doesNotMatch(read(`packages/core/src/${file}`), /companionRemote/i);
}

// Commands reach the app's own transport and nothing that edits the show.
const handler = between(
  app,
  "companionRemoteEventRef.current = ({",
  "const desktop = window.cueDesktop;",
);
assert.match(handler, /runTransportCommand\(id\)/);
// Play before the player has the new song's source would be aborted.
assert.match(handler, /audioRef\.current\?\.src === mediaUrl/);
assert.match(handler, /stepSong\(1\)/);
assert.match(handler, /seek\(0\)/);
assert.doesNotMatch(
  handler,
  /setProject|setDoc|placeAtPlayhead|setEditMode|rmed|handleOscAction/,
);
assert.match(
  between(app, "const runTransportCommand", "const oscPrefsRef"),
  /togglePlayRef\.current\(\)/,
);
assert.match(
  between(app, '<footer className="footer">', "</footer>"),
  /footer-companion-remote/,
);

const main = read("packages/electron/src/main.ts");
assert.ok(main.includes('label: "Companion Remote…"'));
assert.equal(main.split("startCompanionRemote(").length, 2);
assert.ok(
  !between(main, 'label: isMac ? "File"', 'label: isMac ? "Edit"').includes(
    "Companion Remote…",
  ),
);
assert.ok(
  read("packages/electron/src/preload.ts").includes('  "companion-remote",\n'),
);

assert.match(
  read("packages/web/src/CompanionRemotePanel.tsx"),
  /COMPANION_REMOTE_WEB/,
);
for (const doc of ["README.md", "packages/web/src/helpContent.ts"]) {
  assert.match(read(doc), /Window → Companion Remote…/);
  assert.match(read(doc), /Companion Remote needs the desktop app/);
}

console.log("test-companion-remote-ui: ok");
