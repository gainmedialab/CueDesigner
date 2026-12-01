/**
 * Source checks for macOS alpha packaging + Help menu / docs panel.
 *   node packages/web/scripts/test-mac-alpha-help.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "../../..");

const appSrc = fs.readFileSync(path.join(__dirname, "../src/App.tsx"), "utf8");
const cssSrc = fs.readFileSync(
  path.join(__dirname, "../src/styles.css"),
  "utf8",
);
const helpContent = fs.readFileSync(
  path.join(__dirname, "../src/helpContent.ts"),
  "utf8",
);
const helpPanel = fs.readFileSync(
  path.join(__dirname, "../src/HelpPanel.tsx"),
  "utf8",
);
const desktopDts = fs.readFileSync(
  path.join(__dirname, "../src/cueDesktop.d.ts"),
  "utf8",
);
const mainSrc = fs.readFileSync(
  path.join(__dirname, "../../electron/src/main.ts"),
  "utf8",
);
const preloadSrc = fs.readFileSync(
  path.join(__dirname, "../../electron/src/preload.ts"),
  "utf8",
);
const builderYml = fs.readFileSync(
  path.join(__dirname, "../../electron/electron-builder.yml"),
  "utf8",
);
const electronPkg = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "../../electron/package.json"),
    "utf8",
  ),
);
const rootPkg = JSON.parse(
  fs.readFileSync(path.join(root, "package.json"), "utf8"),
);
const alphaMd = fs.readFileSync(path.join(root, "ALPHA.md"), "utf8");
const alphaDocs = fs.readFileSync(
  path.join(root, "docs/alpha-testing.md"),
  "utf8",
);

assert.match(String(electronPkg.version), /^0\.1\.0-alpha\.\d+$/);
assert.match(String(rootPkg.version), /^0\.1\.0-alpha\.\d+$/);
assert.match(rootPkg.scripts["package:mac"] ?? "", /package:mac/);
assert.match(rootPkg.scripts["test:mac-alpha-help"] ?? "", /test-mac-alpha-help/);
assert.match(
  electronPkg.scripts["package:mac"] ?? "",
  /ensure-alpha-version\.mjs/,
);
assert.match(electronPkg.scripts["package:mac"] ?? "", /package-mac\.mjs/);
const ensureAlpha = fs.readFileSync(
  path.join(__dirname, "../../electron/scripts/ensure-alpha-version.mjs"),
  "utf8",
);
const packageMac = fs.readFileSync(
  path.join(__dirname, "../../electron/scripts/package-mac.mjs"),
  "utf8",
);
assert.match(ensureAlpha, /Refusing to package version/);
assert.match(ensureAlpha, /0\.1\.0-alpha/);
assert.match(packageMac, /extraMetadata\.version/);
assert.match(packageMac, /expectedPrefix/);
assert.match(packageMac, /hdiutil detach/);

assert.match(builderYml, /identity:\s*null/);
assert.match(builderYml, /dmg/);
assert.match(builderYml, /zip/);
assert.match(builderYml, /not notarized|Unsigned|alpha/i);
assert.match(builderYml, /productName:\s*ShowCueDesigner/);
assert.match(builderYml, /appId:\s*com\.gainmedialab\.showcuedesigner/);
assert.match(builderYml, /ext:\s*socd/);
assert.match(alphaMd, /\.socd/);
assert.match(appSrc, /\.socd/);
assert.match(mainSrc, /show\.socd/);

assert.match(alphaMd, /right-click/i);
assert.match(alphaMd, /xattr -cr/);
assert.match(alphaMd, /npm run package:mac/);
assert.match(alphaMd, /Gatekeeper|not notarized/i);
assert.match(alphaDocs, /npm run package:mac/);

const requiredTopics = [
  "project",
  "time",
  "grid",
  "tempo",
  "sections",
  "timecode",
  "loop",
  "osc",
  "cues",
  "show-mode",
  "export",
  "shortcuts",
  "alpha",
];
for (const id of requiredTopics) {
  assert.match(helpContent, new RegExp(`id:\\s*"${id}"`));
}
assert.match(helpContent, /Tempo track/);
assert.match(helpContent, /Sections track/);
assert.match(helpContent, /BPM stays on the Grid default row/);
assert.match(helpContent, /Timing ▾/);
assert.match(helpContent, /Planning and export only/);
assert.match(helpPanel, /data-testid="help-docs-panel"/);
assert.match(helpPanel, /Open Keyboard Shortcuts/);

assert.match(appSrc, /openDocsHelp/);
assert.match(appSrc, /openShortcutsHelp/);
assert.match(appSrc, /docsHelpOpen/);
assert.match(appSrc, /showInAppHelpMenu/);
assert.match(appSrc, /case "help"/);
assert.match(appSrc, /case "shortcuts"/);
assert.match(appSrc, /case "help-alpha"/);
assert.match(appSrc, /ShowCueDesigner Help…/);
assert.match(appSrc, /ShowCue<span>Designer<\/span>/);
assert.match(appSrc, /aria-label="ShowCueDesigner"/);
assert.doesNotMatch(appSrc, /className="brand">\s*Cue<span>Designer<\/span>/);
assert.match(appSrc, /Alpha Testing…/);
assert.match(appSrc, /<HelpPanel/);
assert.match(cssSrc, /\.help-docs-panel\b/);

assert.match(desktopDts, /\|\s*"help"/);
assert.match(desktopDts, /\|\s*"shortcuts"/);
assert.match(desktopDts, /\|\s*"help-alpha"/);
assert.match(mainSrc, /label: "ShowCueDesigner Help…"/);
assert.match(mainSrc, /label: "Keyboard Shortcuts…"/);
assert.match(mainSrc, /label: "Alpha Testing…"/);
assert.match(mainSrc, /buildHelpSubmenu/);
assert.match(mainSrc, /ensureHelpOnMenu/);
assert.match(mainSrc, /menuBarHasHelp/);
assert.match(mainSrc, /MenuItem/);
assert.match(mainSrc, /role: "help", label: "Help"/);
assert.match(mainSrc, /append\(/);
assert.match(mainSrc, /ready-to-show/);
assert.match(mainSrc, /installApplicationMenu\(\)/);
assert.match(mainSrc, /getApplicationMenu/);
assert.match(mainSrc, /Help menu items:/);
assert.match(mainSrc, /applicationName: "ShowCueDesigner"/);
assert.match(mainSrc, /ShowCueDesigner · macOS alpha/);
assert.match(mainSrc, /setTitle\(`ShowCueDesigner \$\{appVersionLabel\(\)\}`\)/);
assert.match(mainSrc, /sendFileAction\("help"/);
assert.match(mainSrc, /sendFileAction\("shortcuts"/);
assert.match(mainSrc, /sendFileAction\("help-alpha"/);
assert.match(mainSrc, /\|\s*"help"/);
assert.match(preloadSrc, /"help"/);
assert.match(preloadSrc, /"shortcuts"/);
assert.match(preloadSrc, /"help-alpha"/);
assert.match(appSrc, /dualPathFileActions/);
assert.match(appSrc, /showInAppHelpMenu = true/);
assert.doesNotMatch(appSrc, /data-testid="help-toggle"/);
assert.match(appSrc, /showInAppHelpMenu/);
assert.match(appSrc, /openDocsHelp\("overview"\)/);
assert.match(appSrc, /data-testid="help-open-docs-from-shortcuts"/);
assert.match(alphaMd, /0\.1\.0-alpha\.12/);
assert.match(alphaMd, /Wrong build check/);
assert.match(alphaMd, /ShowCueDesigner-0\.1\.0-alpha\.12-mac-/);
assert.match(alphaMd, /Refusing to package version|refuses/i);
assert.match(alphaMd, /hdiutil detach/);
assert.match(alphaMd, /git checkout main/);
assert.match(alphaMd, /Local Network/);
assert.match(alphaMd, /EHOSTUNREACH/);
assert.match(alphaMd, /mDNS|NSBonjourServices|Bonjour|_osc\._udp/);
assert.match(alphaMd, /ad-hoc|adhoc|Request Local Network/i);
assert.match(builderYml, /NSLocalNetworkUsageDescription/);
assert.match(builderYml, /NSBonjourServices/);
assert.match(builderYml, /_osc\._udp/);
assert.match(builderYml, /_showcuedesigner\._udp/);
assert.match(builderYml, /after-pack-adhoc-sign/);
const afterPackSrc = fs.readFileSync(
  path.join(__dirname, "../../electron/scripts/after-pack-adhoc-sign.mjs"),
  "utf8",
);
assert.match(afterPackSrc, /codesign/);
assert.match(afterPackSrc, /--sign/);
assert.match(afterPackSrc, /com\.gainmedialab\.showcuedesigner|adhoc|Ad-hoc/);
const oscUdpSrc = fs.readFileSync(
  path.join(__dirname, "../../electron/src/oscUdp.ts"),
  "utf8",
);
assert.match(oscUdpSrc, /preferredLocalIpv4/);
assert.match(oscUdpSrc, /Privacy & Security → Local Network/);
assert.match(oscUdpSrc, /com\.gainmedialab\.showcuedesigner/);
const localNetworkProbeSrc = fs.readFileSync(
  path.join(__dirname, "../../electron/src/localNetworkProbe.ts"),
  "utf8",
);
assert.match(localNetworkProbeSrc, /224\.0\.0\.251/);
assert.match(localNetworkProbeSrc, /probeLocalNetworkAccessOnce/);
assert.match(localNetworkProbeSrc, /socket\.connect/);
assert.match(localNetworkProbeSrc, /dns-sd/);
assert.match(localNetworkProbeSrc, /_osc\._udp/);
assert.match(localNetworkProbeSrc, /openLocalNetworkSettings/);
assert.match(mainSrc, /probeLocalNetworkAccessOnce/);
assert.match(mainSrc, /localNetworkProbe/);
assert.match(mainSrc, /cue:local-network-probe/);
assert.match(mainSrc, /Request Local Network Access/);
assert.match(mainSrc, /openLocalNetworkSettings/);
assert.match(preloadSrc, /requestLocalNetworkAccess/);
assert.match(preloadSrc, /openLocalNetworkSettings/);
assert.match(appSrc, /requestLocalNetworkAccess/);
assert.match(appSrc, /openLocalNetworkSettings/);
assert.match(appSrc, /osc-local-network-actions/);

console.log(
  JSON.stringify({
    ok: true,
    version: electronPkg.version,
    helpTopics: requiredTopics.length,
    alphaDocs: true,
    helpMenu: true,
    unsignedMac: true,
    localNetworkPrivacy: true,
    localNetworkProbe: true,
    localNetworkAdhocSign: true,
  }),
);
