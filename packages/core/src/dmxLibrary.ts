/**
 * Library DMX trigger recipes (D2 / D3 remaining slice).
 *
 * Same personal library + cue-link pattern as OSC / MIDI: `action.kind` is
 * `osc` | `midi` | `dmx`. Fire uses the project's thin one-universe DMX
 * output (Art-Net, sACN start code 0x00, or USB dongle). Not a fixture patch.
 */

export const DMX_TRIGGER_MODES = ["pulse", "hold", "clear"] as const;
export type DmxTriggerMode = (typeof DMX_TRIGGER_MODES)[number];

export const DMX_TRIGGER_MODE_LABELS: Record<DmxTriggerMode, string> = {
  pulse: "Pulse",
  hold: "Hold",
  clear: "Clear",
};

/** Reusable thin DMX trigger stored on a library action. */
export type DmxActionPayload = {
  mode: DmxTriggerMode;
  /** 1-based channel. Absent → project binding channel. */
  channel?: number;
  /** 0–255. Absent → project binding value. Clear always sends 0. */
  value?: number;
};

export function isDmxTriggerMode(raw: unknown): raw is DmxTriggerMode {
  return (
    typeof raw === "string" &&
    (DMX_TRIGGER_MODES as readonly string[]).includes(raw)
  );
}

function clampChannel(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(512, Math.trunc(n)));
}

function clampValue(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(255, Math.trunc(n)));
}

export function defaultDmxActionPayload(
  mode: DmxTriggerMode = "pulse",
): DmxActionPayload {
  return { mode };
}

export function normalizeDmxActionPayload(
  raw: unknown,
): DmxActionPayload | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  const mode = isDmxTriggerMode(o.mode) ? o.mode : "pulse";
  const payload: DmxActionPayload = { mode };
  if (o.channel !== undefined && o.channel !== null && o.channel !== "") {
    payload.channel = clampChannel(o.channel, 1);
  }
  if (o.value !== undefined && o.value !== null && o.value !== "") {
    payload.value = clampValue(o.value, 255);
  }
  return payload;
}

export function cloneDmxActionPayload(
  payload: DmxActionPayload,
): DmxActionPayload {
  const next: DmxActionPayload = { mode: payload.mode };
  if (payload.channel !== undefined) next.channel = payload.channel;
  if (payload.value !== undefined) next.value = payload.value;
  return next;
}

export function formatDmxActionPreview(payload: DmxActionPayload): string {
  const p = normalizeDmxActionPayload(payload) ?? defaultDmxActionPayload();
  const label = DMX_TRIGGER_MODE_LABELS[p.mode];
  const ch = p.channel != null ? ` ch ${p.channel}` : "";
  if (p.mode === "clear") return `${label}${ch}`;
  const val = p.value != null ? `=${p.value}` : "";
  return `${label}${ch}${val}`;
}

export function dmxActionSearchHaystack(
  payload: DmxActionPayload | undefined,
): string {
  if (!payload) return "";
  return [
    "dmx",
    payload.mode,
    DMX_TRIGGER_MODE_LABELS[payload.mode] ?? "",
    formatDmxActionPreview(payload),
    payload.channel != null ? String(payload.channel) : "",
  ].join(" ");
}

/** Resolve trigger channel / value against the project binding. */
export function resolveDmxTrigger(
  payload: DmxActionPayload,
  binding: { dmxChannel: number; dmxValue: number },
): { mode: DmxTriggerMode; channel: number; value: number } {
  const p = normalizeDmxActionPayload(payload) ?? defaultDmxActionPayload();
  const channel = p.channel ?? binding.dmxChannel;
  const value = p.mode === "clear" ? 0 : (p.value ?? binding.dmxValue);
  return { mode: p.mode, channel, value };
}
