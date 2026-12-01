/**
 * macOS Local Network Access (LNA) probe for Sequoia+.
 *
 * Packaged apps need `NSLocalNetworkUsageDescription` + `NSBonjourServices`
 * in Info.plist. The consent dialog only appears after the process performs a
 * local-network operation — plain Wing OSC unicast may fail with EHOSTUNREACH
 * without ever listing ShowCueDesigner under System Settings → Privacy &
 * Security → Local Network.
 *
 * #52 shipped a one-shot UDP byte to mDNS multicast (224.0.0.251:5353). That is
 * a real LNA operation per TN3179, but it is not Apple’s recommended trigger and
 * has been unreliable on unsigned / linker-signed Electron DMGs (TCC often
 * attributes the process as “Electron” instead of ShowCueDesigner). This module
 * stacks stronger triggers:
 *
 * 1. UDP `connect()` to link-local IPv6 + LAN IPv4 / multicast / broadcast
 *    (TN3179 “Trigger the local network alert” — no traffic required).
 * 2. Join + send on the mDNS multicast group (send + receive-multicast paths).
 * 3. Resolve a `.local` name (DNS local = LNA).
 * 4. Brief `dns-sd -B _osc._udp` Bonjour browse (declared in NSBonjourServices);
 *    child ops are attributed to this app as responsible code (TN3179).
 *
 * Sockets stay open briefly so a short-lived op does not race FB16131937.
 * No-op off darwin. Prefer ad-hoc (or Developer ID) signing so TCC binds the
 * grant to `com.gainmedialab.showcuedesigner`.
 *
 * @see https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy
 */
import { spawn } from "node:child_process";
import * as dgram from "node:dgram";
import * as dns from "node:dns";
import * as os from "node:os";

const MDNS_MULTICAST_ADDRESS = "224.0.0.251";
const MDNS_PORT = 5353;
const DISCARD_PORT = 9;
/** Keep probe sockets alive long enough for the system alert to appear. */
const PROBE_HOLD_MS = 3500;
const DNS_SD_BROWSE_MS = 3000;

let probed = false;

type Closable = { close: () => void };

function safeClose(target: Closable): void {
  try {
    target.close();
  } catch {
    /* ignore */
  }
}

function holdThenClose(targets: Closable[], ms = PROBE_HOLD_MS): void {
  setTimeout(() => {
    for (const t of targets) safeClose(t);
  }, ms).unref?.();
}

/** Non-internal IPv4 addresses on broadcast-capable interfaces. */
function ipv4LanAddresses(): Array<{ address: string; iface: string }> {
  const out: Array<{ address: string; iface: string }> = [];
  const nics = os.networkInterfaces();
  for (const [iface, entries] of Object.entries(nics)) {
    if (!entries) continue;
    for (const e of entries) {
      if (e.internal) continue;
      if (e.family !== "IPv4" && (e.family as unknown) !== 4) continue;
      out.push({ address: e.address, iface });
    }
  }
  return out;
}

/** Link-local IPv6 addresses with scope (fe80::…%en0). */
function ipv6LinkLocalScoped(): string[] {
  const out: string[] = [];
  const nics = os.networkInterfaces();
  for (const [iface, entries] of Object.entries(nics)) {
    if (!entries) continue;
    for (const e of entries) {
      if (e.internal) continue;
      if (e.family !== "IPv6" && (e.family as unknown) !== 6) continue;
      const addr = e.address.toLowerCase();
      if (!addr.startsWith("fe80:")) continue;
      // Node connect() wants scoped form for link-local.
      const bare = addr.split("%")[0]!;
      out.push(`${bare}%${iface}`);
    }
  }
  return out;
}

/** Same-subnet .1 guess from a /24-ish host (best-effort LAN unicast connect). */
function guessGatewayV4(host: string): string | null {
  const parts = host.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [a, b, c] = parts;
  if (a === 127) return null;
  return `${a}.${b}.${c}.1`;
}

function connectUdp(
  type: "udp4" | "udp6",
  port: number,
  address: string,
  label: string,
  held: Closable[],
): void {
  const socket = dgram.createSocket({ type, reuseAddr: true });
  held.push(socket);
  socket.on("error", (err) => {
    console.warn(
      `[ShowCueDesigner] Local Network probe ${label}:`,
      err.message,
    );
  });
  try {
    // TN3179: connecting a UDP socket to a local-network address triggers LNA
    // without generating traffic.
    socket.connect(port, address, () => {
      console.log(
        `[ShowCueDesigner] Local Network probe connected (${label} → ${address}:${port})`,
      );
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(
      `[ShowCueDesigner] Local Network probe ${label} connect:`,
      message,
    );
  }
}

function probeMdnsMulticast(held: Closable[]): void {
  const socket = dgram.createSocket({ type: "udp4", reuseAddr: true });
  held.push(socket);
  socket.on("error", (err) => {
    console.warn(
      "[ShowCueDesigner] Local Network probe mDNS socket:",
      err.message,
    );
  });

  socket.bind(0, () => {
    try {
      socket.addMembership(MDNS_MULTICAST_ADDRESS);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(
        "[ShowCueDesigner] Local Network probe mDNS join:",
        message,
      );
    }
    const message = Buffer.from([0]);
    socket.send(
      message,
      0,
      message.length,
      MDNS_PORT,
      MDNS_MULTICAST_ADDRESS,
      (err) => {
        if (err) {
          console.warn(
            "[ShowCueDesigner] Local Network probe mDNS send:",
            err.message,
          );
        } else {
          console.log(
            "[ShowCueDesigner] Local Network probe sent (mDNS multicast)",
          );
        }
      },
    );
  });
}

function probeLocalDnsLookup(): void {
  // Resolving *.local requires local network access (TN3179 DNS operations).
  dns.lookup(
    "showcuedesigner-lna-probe.local",
    { all: false },
    (err) => {
      if (err) {
        console.log(
          "[ShowCueDesigner] Local Network probe .local lookup (expected miss):",
          err.message,
        );
      }
    },
  );
}

/**
 * Bonjour browse for `_osc._udp` (declared in Info.plist NSBonjourServices).
 * Prefer system `dns-sd` over a native NWBrowser addon — no extra deps, and
 * TN3179 attributes helper LAN ops to this app as responsible code.
 */
function probeBonjourBrowse(): void {
  try {
    const child = spawn(
      "dns-sd",
      ["-B", "_osc._udp", "local."],
      {
        stdio: "ignore",
        detached: false,
      },
    );
    child.on("error", (err) => {
      console.warn(
        "[ShowCueDesigner] Local Network probe dns-sd:",
        err.message,
      );
    });
    const killTimer = setTimeout(() => {
      try {
        child.kill("SIGTERM");
      } catch {
        /* ignore */
      }
    }, DNS_SD_BROWSE_MS);
    killTimer.unref?.();
    child.on("exit", () => {
      clearTimeout(killTimer);
    });
    console.log(
      "[ShowCueDesigner] Local Network probe Bonjour browse (_osc._udp via dns-sd)",
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn("[ShowCueDesigner] Local Network probe dns-sd spawn:", message);
  }
}

/**
 * Fire LNA triggers. Safe from `app.whenReady` and from UI “retry permission”.
 * Pass `{ force: true }` to run again (e.g. after the user opens OSC drawer).
 */
export function probeLocalNetworkAccessOnce(
  opts: { force?: boolean } = {},
): void {
  if (process.platform !== "darwin") return;
  if (probed && !opts.force) return;
  probed = true;

  const held: Closable[] = [];

  // 1) Apple TN3179 recommended: UDP connect to local-network addresses.
  for (const scoped of ipv6LinkLocalScoped()) {
    // Random-ish host part: keep link-local prefix, vary bottom hextets lightly
    // by connecting to our own scoped addr and fe80::1%iface.
    connectUdp("udp6", DISCARD_PORT, scoped, "udp6-self", held);
    const iface = scoped.includes("%") ? scoped.split("%")[1]! : "";
    if (iface) {
      connectUdp("udp6", DISCARD_PORT, `fe80::1%${iface}`, "udp6-ll", held);
    }
  }

  connectUdp("udp4", DISCARD_PORT, MDNS_MULTICAST_ADDRESS, "udp4-mdns", held);
  connectUdp("udp4", DISCARD_PORT, "255.255.255.255", "udp4-bcast", held);

  const seenGw = new Set<string>();
  for (const { address } of ipv4LanAddresses()) {
    const gw = guessGatewayV4(address);
    if (!gw || seenGw.has(gw) || gw === address) continue;
    seenGw.add(gw);
    connectUdp("udp4", DISCARD_PORT, gw, "udp4-lan", held);
  }

  // 2) mDNS multicast join + send (Electron community pattern + receive path).
  probeMdnsMulticast(held);

  // 3) .local DNS resolution.
  probeLocalDnsLookup();

  // 4) Bonjour browse of declared _osc._udp service.
  probeBonjourBrowse();

  holdThenClose(held);
  console.log(
    "[ShowCueDesigner] Local Network probe armed — allow ShowCueDesigner if macOS prompts " +
      "(ignore old CueDesigner row)",
  );
}

/**
 * Open System Settings near Local Network privacy.
 * Sequoia deep-links are imperfect; try Privacy_LocalNetwork then Privacy & Security.
 */
export async function openLocalNetworkSettings(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (process.platform !== "darwin") {
    return { ok: false, error: "Local Network settings are macOS-only" };
  }

  const attempts: Array<() => Promise<void>> = [
    // Best-effort Sequoia anchor (often lands on Privacy & Security).
    () =>
      execOpen(
        "x-apple.systempreferences:com.apple.preference.security?Privacy_LocalNetwork",
      ),
    () =>
      execOpen(
        "x-apple.systempreferences:com.apple.settings.PrivacySecurity.extension",
      ),
    // AppleScript reveal — better chance of scrolling to Local Network.
    () =>
      execFilePromise("osascript", [
        "-e",
        'tell application "System Settings" to activate',
        "-e",
        'tell application "System Settings" to reveal anchor "Privacy_LocalNetwork" of pane id "com.apple.preference.security"',
      ]),
  ];

  let lastError = "Unable to open System Settings";
  for (const run of attempts) {
    try {
      await run();
      return { ok: true };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }
  return { ok: false, error: lastError };
}

function execOpen(target: string): Promise<void> {
  return execFilePromise("open", [target]);
}

function execFilePromise(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "ignore" });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0 || code === null) resolve();
      else reject(new Error(`${cmd} exited ${code}`));
    });
  });
}
