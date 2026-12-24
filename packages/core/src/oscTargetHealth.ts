/**
 * Project OSC target health — UI copy and last-check records.
 *
 * UDP is connectionless: a successful send does not prove the desk received
 * the datagram, and most OSC targets never reply. Desktop probes report
 * whether the OS accepted the UDP send (and any immediate ICMP / socket error).
 * Web has no UDP, so health degrades to "needs desktop".
 */

export const OSC_TARGET_PROBE_ADDRESS = "/cuedesigner/osc/probe";

export const OSC_TARGET_HEALTH_UDP_NOTE =
  "UDP send checked. Most OSC targets do not reply, so this is not proof the desk received it.";

export const OSC_TARGET_HEALTH_WEB =
  "UDP probe needs the desktop app. The browser cannot send OSC.";

export type OscTargetHealthState =
  | "unknown"
  | "checking"
  | "send_ok"
  | "unreachable"
  | "web_unavailable";

export type OscTargetHealth = {
  targetId: string;
  host: string;
  port: number;
  state: OscTargetHealthState;
  lastError: string | null;
  lastCheckedAt: string | null;
  detail: string;
};

export type OscTargetProbeResult = {
  sendAccepted: boolean;
  /** True only if a UDP datagram came back. OSC targets usually stay silent. */
  replyReceived: boolean;
  error: string | null;
  detail: string;
};

export function emptyOscTargetHealth(
  targetId: string,
  host: string,
  port: number,
): OscTargetHealth {
  return {
    targetId,
    host,
    port,
    state: "unknown",
    lastError: null,
    lastCheckedAt: null,
    detail: "Not checked yet",
  };
}

export function webOscTargetHealth(
  targetId: string,
  host: string,
  port: number,
): OscTargetHealth {
  return {
    targetId,
    host,
    port,
    state: "web_unavailable",
    lastError: OSC_TARGET_HEALTH_WEB,
    lastCheckedAt: null,
    detail: OSC_TARGET_HEALTH_WEB,
  };
}

export function oscTargetHealthFromProbe(
  targetId: string,
  host: string,
  port: number,
  result: OscTargetProbeResult,
  checkedAt: string = new Date().toISOString(),
): OscTargetHealth {
  if (result.error || !result.sendAccepted) {
    const error = result.error || "UDP send failed";
    return {
      targetId,
      host,
      port,
      state: "unreachable",
      lastError: error,
      lastCheckedAt: checkedAt,
      detail: result.detail || error,
    };
  }
  const reply = result.replyReceived
    ? "Target replied to the probe."
    : OSC_TARGET_HEALTH_UDP_NOTE;
  return {
    targetId,
    host,
    port,
    state: "send_ok",
    lastError: null,
    lastCheckedAt: checkedAt,
    detail: result.detail || reply,
  };
}

export function oscTargetHealthFromSend(
  _prev: OscTargetHealth | undefined,
  targetId: string,
  host: string,
  port: number,
  send: { ok: true } | { ok: false; error: string },
  checkedAt: string = new Date().toISOString(),
): OscTargetHealth {
  if (send.ok) {
    return oscTargetHealthFromProbe(
      targetId,
      host,
      port,
      {
        sendAccepted: true,
        replyReceived: false,
        error: null,
        detail: OSC_TARGET_HEALTH_UDP_NOTE,
      },
      checkedAt,
    );
  }
  return oscTargetHealthFromProbe(
    targetId,
    host,
    port,
    {
      sendAccepted: false,
      replyReceived: false,
      error: send.error,
      detail: send.error,
    },
    checkedAt,
  );
}

export function oscTargetHealthLabel(health: OscTargetHealth | undefined): string {
  if (!health || health.state === "unknown") return "Unchecked";
  if (health.state === "checking") return "Checking…";
  if (health.state === "send_ok") return "Send OK";
  if (health.state === "unreachable") return "Unreachable";
  return "Desktop only";
}
