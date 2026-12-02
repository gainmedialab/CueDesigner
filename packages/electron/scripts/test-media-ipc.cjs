/**
 * Exercises the desktop Media-folder IPC (cue:save-file / media-read / media-write)
 * against a mocked `electron` module — no GUI needed.
 */
const Module = require("module");
const fs = require("fs"), path = require("path"), os = require("os");
const handlers = {}, listeners = {};
function deep() { const f = function () {}; return new Proxy(f, { get: (t, k) => k === "then" ? undefined : deep(), apply: () => deep(), construct: () => deep() }); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cue-"));
let nextSave = path.join(tmp, "A", "Show One.socd");
const win = { id: 1, isDestroyed: () => false };
const electron = new Proxy({}, { get(_, k) {
  if (k === "ipcMain") return { handle: (c, f) => (handlers[c] = f), on: (c, f) => (listeners[c] = f), removeHandler() {} };
  if (k === "BrowserWindow") { const B = function () { return deep(); }; B.fromWebContents = () => win; B.getAllWindows = () => []; return B; }
  if (k === "dialog") return { showSaveDialog: async () => ({ canceled: false, filePath: nextSave }) };
  if (k === "app") return { whenReady: () => ({ then: (cb) => { cb(); return deep(); } }), requestSingleInstanceLock: () => true, getPath: () => tmp, getVersion: () => "0.0.0", getName: () => "ShowCueDesigner", isPackaged: false, on() {}, setName() {}, quit() {}, commandLine: deep() };
  return deep();
}});
const orig = Module._load;
Module._load = function (req, ...r) { return req === "electron" ? electron : orig.call(this, req, ...r); };
process.on("unhandledRejection", () => {});
try { require(path.join(__dirname, "..", "dist", "main.js")); } catch { /* mocked app bootstrap may fail after IPC is wired */ }
(async () => {
  const assert = require("assert");
  console.log("handlers:", Object.keys(handlers).filter(k=>k.includes("media")||k.includes("save")), Object.keys(listeners).filter(k=>k.includes("project")));
  const ev = { sender: {} };
  const wav = Buffer.from("RIFFxxxxWAVEdata-A");
  fs.mkdirSync(path.join(tmp, "A"), { recursive: true });
  // no project path yet
  assert.deepStrictEqual(await handlers["cue:media-read"](ev, { file: "a.wav" }), { ok: false, reason: "no-project-path" });
  // save project with media
  let r = await handlers["cue:save-file"](ev, { defaultPath: "x.socd", data: new Uint8Array([123,125]), trackProjectPath: true,
    mediaFiles: [{ file: "a.wav", data: new Uint8Array(wav) }], mediaManifest: [{ file: "a.wav" }, { file: "gone.wav" }] });
  console.log("save1", JSON.stringify(r));
  assert(r.ok && r.media.written === 1 && r.media.missing[0] === "gone.wav");
  assert(fs.existsSync(path.join(tmp, "A", "Show_One_Media", "a.wav")));
  // read back lazily
  let rd = await handlers["cue:media-read"](ev, { file: "a.wav" });
  assert(rd.ok && rd.viaMediaFolder && Buffer.from(rd.data).equals(wav));
  // traversal rejected
  assert.strictEqual((await handlers["cue:media-read"](ev, { file: "../Show One.socd", name: "../../etc/passwd" })).ok, false);
  // Save As to new dir: copies from old folder
  nextSave = path.join(tmp, "B", "Copy.socd"); fs.mkdirSync(path.join(tmp, "B"));
  r = await handlers["cue:save-file"](ev, { defaultPath: "c.socd", data: new Uint8Array([1]), trackProjectPath: true, mediaManifest: [{ file: "a.wav" }] });
  console.log("save2", JSON.stringify(r));
  assert(r.media.copied === 1 && fs.existsSync(path.join(tmp, "B", "Copy_Media", "a.wav")));
  // import write
  let w = await handlers["cue:media-write"](ev, { file: "b.wav", data: new Uint8Array(wav) });
  assert(w.ok && fs.existsSync(path.join(tmp, "B", "Copy_Media", "b.wav")));
  // legacy: file next to socd, found by name
  fs.writeFileSync(path.join(tmp, "B", "legacy.wav"), wav);
  rd = await handlers["cue:media-read"](ev, { file: "nope.wav", name: "legacy.wav" });
  assert(rd.ok && !rd.viaMediaFolder);
  // share (no tracking) must not move path; clear
  listeners["cue:project-path-clear"](ev);
  assert.strictEqual((await handlers["cue:media-read"](ev, { file: "a.wav" })).reason, "no-project-path");
  console.log("electron media ipc: ok");
  process.exit(0);
})();
