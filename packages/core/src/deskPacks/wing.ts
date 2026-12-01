/**
 * Behringer Wing OSC pack v0 — curated snapshot / mute / DCA actions.
 *
 * Addresses from public Wing OSC documentation (Music Tribe / community docs):
 * - UDP OSC port 2223
 * - `/ch|dca|main|bus|mgrp/N/mute` int 0..1 (1 = muted)
 * - Faders as dB float (`/…/fdr`)
 * - Show item recall: `/$ctl/lib/$actionidx` + `/$ctl/lib/$action` GO|GONEXT|GOPREV
 *   (requires an open Show on the console)
 *
 * Do not copy Bitfocus Companion module source — learn from docs/behavior only.
 */

import type { DeskPack } from "../deskPack.js";
import { WING_OSC_DEFAULT_PORT } from "../deskPack.js";

const muteOnOff = [
  { value: 1, label: "Mute" },
  { value: 0, label: "Unmute" },
] as const;

/** Wing pack v0 — ≤15 actions, snapshot/mute-heavy. */
export const WING_PACK_V0: DeskPack = {
  id: "wing",
  label: "Behringer Wing",
  firmwareHint: "OSC UDP 2223 · show item recall needs an open Show",
  defaultPort: WING_OSC_DEFAULT_PORT,
  actions: [
    {
      id: "snap.recall",
      label: "Recall show item",
      category: "snapshots",
      keywords: ["snapshot", "scene", "snap", "go", "library", "show"],
      params: [
        {
          id: "index",
          label: "Item #",
          kind: "int",
          min: 0,
          max: 16384,
          step: 1,
          default: 1,
        },
      ],
      messages: [
        {
          address: "/$ctl/lib/$actionidx",
          args: [{ type: "i", from: "param", param: "index" }],
        },
        {
          address: "/$ctl/lib/$action",
          args: [{ type: "s", from: "const", value: "GO" }],
        },
      ],
    },
    {
      id: "snap.go_next",
      label: "Show GO NEXT",
      category: "snapshots",
      keywords: ["snapshot", "gonext", "next", "scene"],
      params: [],
      messages: [
        {
          address: "/$ctl/lib/$action",
          args: [{ type: "s", from: "const", value: "GONEXT" }],
        },
      ],
    },
    {
      id: "snap.go_prev",
      label: "Show GO PREV",
      category: "snapshots",
      keywords: ["snapshot", "goprev", "previous", "scene"],
      params: [],
      messages: [
        {
          address: "/$ctl/lib/$action",
          args: [{ type: "s", from: "const", value: "GOPREV" }],
        },
      ],
    },
    {
      id: "ch.mute",
      label: "Channel mute",
      category: "channels",
      keywords: ["ch", "mute", "unmute", "strip"],
      params: [
        {
          id: "ch",
          label: "Channel",
          kind: "int",
          min: 1,
          max: 40,
          step: 1,
          default: 1,
        },
        {
          id: "mute",
          label: "State",
          kind: "enum",
          options: [...muteOnOff],
          default: 1,
        },
      ],
      messages: [
        {
          address: "/ch/{ch}/mute",
          args: [{ type: "i", from: "param", param: "mute" }],
        },
      ],
    },
    {
      id: "ch.level",
      label: "Channel level",
      category: "channels",
      keywords: ["ch", "fader", "level", "db"],
      params: [
        {
          id: "ch",
          label: "Channel",
          kind: "int",
          min: 1,
          max: 40,
          step: 1,
          default: 1,
        },
        {
          id: "db",
          label: "Level (dB)",
          kind: "float",
          min: -144,
          max: 10,
          step: 0.5,
          default: 0,
        },
      ],
      messages: [
        {
          address: "/ch/{ch}/fdr",
          args: [{ type: "f", from: "param", param: "db" }],
        },
      ],
    },
    {
      id: "dca.mute",
      label: "DCA mute",
      category: "dcas",
      keywords: ["dca", "mute", "unmute", "vca"],
      params: [
        {
          id: "dca",
          label: "DCA",
          kind: "int",
          min: 1,
          max: 16,
          step: 1,
          default: 1,
        },
        {
          id: "mute",
          label: "State",
          kind: "enum",
          options: [...muteOnOff],
          default: 1,
        },
      ],
      messages: [
        {
          address: "/dca/{dca}/mute",
          args: [{ type: "i", from: "param", param: "mute" }],
        },
      ],
    },
    {
      id: "dca.level",
      label: "DCA level",
      category: "dcas",
      keywords: ["dca", "fader", "level", "db", "vca"],
      params: [
        {
          id: "dca",
          label: "DCA",
          kind: "int",
          min: 1,
          max: 16,
          step: 1,
          default: 1,
        },
        {
          id: "db",
          label: "Level (dB)",
          kind: "float",
          min: -144,
          max: 10,
          step: 0.5,
          default: 0,
        },
      ],
      messages: [
        {
          address: "/dca/{dca}/fdr",
          args: [{ type: "f", from: "param", param: "db" }],
        },
      ],
    },
    {
      id: "main.mute",
      label: "Main mute",
      category: "mains",
      keywords: ["main", "lr", "master", "mute"],
      params: [
        {
          id: "main",
          label: "Main",
          kind: "int",
          min: 1,
          max: 4,
          step: 1,
          default: 1,
        },
        {
          id: "mute",
          label: "State",
          kind: "enum",
          options: [...muteOnOff],
          default: 1,
        },
      ],
      messages: [
        {
          address: "/main/{main}/mute",
          args: [{ type: "i", from: "param", param: "mute" }],
        },
      ],
    },
    {
      id: "bus.mute",
      label: "Bus mute",
      category: "other",
      keywords: ["bus", "mute", "aux send"],
      params: [
        {
          id: "bus",
          label: "Bus",
          kind: "int",
          min: 1,
          max: 16,
          step: 1,
          default: 1,
        },
        {
          id: "mute",
          label: "State",
          kind: "enum",
          options: [...muteOnOff],
          default: 1,
        },
      ],
      messages: [
        {
          address: "/bus/{bus}/mute",
          args: [{ type: "i", from: "param", param: "mute" }],
        },
      ],
    },
    {
      id: "mgrp.mute",
      label: "Mute group",
      category: "other",
      keywords: ["mgrp", "mutegroup", "group"],
      params: [
        {
          id: "mgrp",
          label: "Group",
          kind: "int",
          min: 1,
          max: 8,
          step: 1,
          default: 1,
        },
        {
          id: "mute",
          label: "State",
          kind: "enum",
          options: [
            { value: 1, label: "Active" },
            { value: 0, label: "Open" },
          ],
          default: 1,
        },
      ],
      messages: [
        {
          address: "/mgrp/{mgrp}/mute",
          args: [{ type: "i", from: "param", param: "mute" }],
        },
      ],
    },
  ],
};

/** Built-in desk packs registry (v0: Wing only). */
export const BUILTIN_DESK_PACKS: readonly DeskPack[] = [WING_PACK_V0];

export function deskPackForTargetKind(
  kind: "none" | "wing",
): DeskPack | null {
  if (kind === "wing") return WING_PACK_V0;
  return null;
}
