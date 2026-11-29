#!/usr/bin/env node
/**
 * Windows NSIS/portable packaging works on win32 natively and on Linux/macOS
 * via electron-builder cross-compile (NSIS needs Wine on non-Windows hosts).
 * Fail only when an explicit CUEDESIGNER_REQUIRE_WIN_HOST=1 is set — used by
 * release checklists that insist on a native Windows packaging machine.
 */
if (
  process.env.CUEDESIGNER_REQUIRE_WIN_HOST === "1" &&
  process.platform !== "win32"
) {
  console.error(
    `[package:win] Refusing to run on ${process.platform} (CUEDESIGNER_REQUIRE_WIN_HOST=1).\n` +
      `  Build the NSIS installer / portable .exe on a Windows machine:\n` +
      `    npm run package:win\n` +
      `  Or unset CUEDESIGNER_REQUIRE_WIN_HOST to allow Linux/macOS cross-compile\n` +
      `  (Wine required for NSIS on non-Windows).\n` +
      `  Smoke the Windows pack layout from any host with:\n` +
      `    npm run package:win:dir -w @cuedesigner/electron`,
  );
  process.exit(1);
}

if (process.platform !== "win32") {
  console.log(
    `[package:win] Cross-compiling on ${process.platform} → portable .exe` +
      ` (NSIS setup needs Windows).\n` +
      `  Layout smoke: npm run package:win:dir -w @cuedesigner/electron`,
  );
}
