/**
 * One-shot macOS Local Network Access (LNA) probe for Sequoia+.
 *
 * Packaged apps need `NSLocalNetworkUsageDescription` (and usually
 * `NSBonjourServices`) in Info.plist. The consent dialog only appears after
 * the process performs a local-network operation — plain Wing OSC unicast may
 * fail with EHOSTUNREACH without ever listing ShowCueDesigner under
 * System Settings → Privacy & Security → Local Network.
 *
 * Documented Electron pattern: send one UDP datagram to the mDNS multicast
 * group (224.0.0.251:5353). No-op on non-darwin platforms.
 *
 * @see https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy
 */
import * as dgram from "node:dgram";

const MDNS_MULTICAST_ADDRESS = "224.0.0.251";
const MDNS_PORT = 5353;

let probed = false;

/**
 * Fire-and-forget LNA trigger. Safe to call once from `app.whenReady`.
 * Errors are expected when the user has already denied Local Network.
 */
export function probeLocalNetworkAccessOnce(): void {
  if (process.platform !== "darwin") return;
  if (probed) return;
  probed = true;

  const socket = dgram.createSocket({ type: "udp4", reuseAddr: true });
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try {
      socket.close();
    } catch {
      /* ignore */
    }
  };

  socket.on("error", (err) => {
    console.warn(
      "[ShowCueDesigner] Local Network probe socket error:",
      err.message,
    );
    close();
  });

  // Ephemeral bind, then one multicast byte — enough for TCC to classify
  // ShowCueDesigner (com.gainmedialab.showcuedesigner) and show Allow / Don't Allow.
  socket.bind(0, () => {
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
            "[ShowCueDesigner] Local Network probe send:",
            err.message,
          );
        } else {
          console.log(
            "[ShowCueDesigner] Local Network probe sent (mDNS multicast) — allow ShowCueDesigner if macOS prompts",
          );
        }
        close();
      },
    );
  });
}
