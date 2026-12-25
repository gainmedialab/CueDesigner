/**
 * Desktop UDP / USB bridge for Art-Net / sACN timecode and thin DMX.
 * Web has no UDP or USB serial — callers must check hasNetworkTimecodeUdp()
 * and hasUsbDmxSerial().
 */

export function hasNetworkTimecodeUdp(): boolean {
  return Boolean(
    window.cueDesktop?.setArtNetListen &&
      window.cueDesktop?.sendNetworkPacket &&
      window.cueDesktop?.onNetworkPacket,
  );
}

export function hasUsbDmxSerial(): boolean {
  return Boolean(
    window.cueDesktop?.listUsbDmxPorts && window.cueDesktop?.sendUsbDmx,
  );
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary);
}

export function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

let sessionCid: Uint8Array | null = null;

/** Stable 16-byte sACN CID for this renderer session. */
export function networkSessionCid(): Uint8Array {
  if (sessionCid) return sessionCid;
  const cid = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(cid);
  } else {
    for (let i = 0; i < 16; i++) cid[i] = Math.floor(Math.random() * 256);
  }
  sessionCid = cid;
  return cid;
}
