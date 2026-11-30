# ShowCueDesigner icons

| Asset | Path | Role |
|-------|------|------|
| Master PNG | `packages/electron/build/icon.png` | Source for electron-builder (macOS `.icns`, Windows `.ico`) |
| Entitlements | `packages/electron/build/entitlements.mac.plist` | macOS hardened runtime |

electron-builder reads `directories.buildResources: build` and generates platform icons from `icon.png` at package time. There is no checked-in `.icns` — rebuild the DMG to refresh dock / Finder icons.

**Design:** dark show-floor slate (`#0e1218`), teal timeline with cue diamonds + playhead, **SC** monogram (ShowCueDesigner). Not a generic single-letter “C”.
