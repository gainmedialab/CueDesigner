/**
 * Ad-hoc codesign packaged macOS .app when no Developer ID is configured.
 *
 * electron-builder 25 with `mac.identity: null` leaves the main executable
 * linker-signed as Identifier=Electron (Info.plist unbound). Sequoia Local
 * Network privacy then attributes LAN ops to “Electron” instead of
 * com.gainmedialab.showcuedesigner — so ShowCueDesigner never appears in
 * System Settings → Privacy & Security → Local Network and Wing OSC gets
 * EHOSTUNREACH with no Allow dialog.
 *
 * Ad-hoc signing (`codesign -s -`) binds the bundle id for TCC. Still not
 * notarized / Gatekeeper-friendly — alpha testers keep using right-click Open
 * / `xattr -cr`. When CSC_LINK / a real `mac.identity` is set, electron-builder
 * already signed and this hook no-ops.
 *
 * @see https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/** @param {import('electron-builder').AfterPackContext} context */
export default async function afterPack(context) {
  if (process.platform !== "darwin") return;
  if (context.electronPlatformName !== "darwin") return;

  const mac = context.packager?.config?.mac ?? {};
  const identity = mac.identity;
  // Real signing identity configured — leave electron-builder's signature alone.
  if (typeof identity === "string" && identity.trim() !== "" && identity !== "-") {
    console.log(
      `[after-pack] Skipping ad-hoc sign (mac.identity=${JSON.stringify(identity)})`,
    );
    return;
  }
  if (process.env.CSC_LINK || process.env.CSC_NAME) {
    console.log(
      "[after-pack] Skipping ad-hoc sign (CSC_LINK / CSC_NAME present)",
    );
    return;
  }

  const appName = context.packager.appInfo.productFilename;
  const appPath = path.join(context.appOutDir, `${appName}.app`);
  if (!fs.existsSync(appPath)) {
    console.warn(`[after-pack] Missing app bundle at ${appPath}`);
    return;
  }

  const entitlements = path.join(
    context.packager.projectDir,
    "build",
    "entitlements.mac.plist",
  );
  const args = ["--force", "--deep", "--sign", "-"];
  // Do NOT pass --options runtime: ad-hoc + hardened runtime rejects Electron's
  // pre-signed framework (library validation). Alpha stays Gatekeeper-blocked.
  if (fs.existsSync(entitlements)) {
    args.push("--entitlements", entitlements);
  }
  args.push(appPath);

  console.log(
    `[after-pack] Ad-hoc codesign for Local Network TCC: codesign ${args.join(" ")}`,
  );
  try {
    execFileSync("codesign", args, { stdio: "inherit" });
    execFileSync("codesign", ["-dvv", appPath], { stdio: "inherit" });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(
      `[after-pack] Ad-hoc codesign failed (continuing): ${message}`,
    );
  }
}
