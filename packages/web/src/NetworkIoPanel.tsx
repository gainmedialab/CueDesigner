/**
 * Window → Art-Net / sACN… — network timecode destinations and thin DMX
 * (Art-Net, sACN start code 0x00, USB Enttec-class). Chase / generate stay
 * in Window → Timecode….
 */
import type { DmxOutputKind, NetworkIoBinding, UsbDmxAdapter } from "@cuedesigner/core";
import {
  DMX_SEND_WEB,
  NETWORK_TIMECODE_UNCERTIFIED,
  NETWORK_TIMECODE_WEB,
} from "@cuedesigner/core";

export interface UsbDmxPortOption {
  path: string;
  label: string;
}

export interface NetworkIoPanelProps {
  open: boolean;
  desktop: boolean;
  focused: boolean;
  binding: NetworkIoBinding;
  disabled?: boolean;
  listenDetail: string | null;
  dmxStatus: string | null;
  usbPorts: UsbDmxPortOption[];
  usbPortsIssue: string | null;
  onClose: () => void;
  onBindingChange: (patch: Partial<NetworkIoBinding>) => void;
  onRefreshUsbPorts: () => void;
  onPulseDmx: () => void;
  onHoldDmx: () => void;
  onClearDmx: () => void;
}

export function NetworkIoPanel({
  open,
  desktop,
  focused,
  binding,
  disabled,
  listenDetail,
  dmxStatus,
  usbPorts,
  usbPortsIssue,
  onClose,
  onBindingChange,
  onRefreshUsbPorts,
  onPulseDmx,
  onHoldDmx,
  onClearDmx,
}: NetworkIoPanelProps) {
  if (!open) return null;

  const output = binding.dmxOutput;

  return (
    <div
      id="network-io-panel"
      className={`network-io-panel${focused ? " focused" : ""}`}
      role="dialog"
      aria-label="Art-Net / sACN"
      aria-modal="false"
      data-testid="network-io-panel"
    >
      <div className="timecode-panel-header">
        <h2>Art-Net / sACN</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title="Close Art-Net / sACN"
          aria-label="Close Art-Net / sACN"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {!desktop ? (
        <p className="network-io-web-note" data-testid="network-io-web-note">
          {NETWORK_TIMECODE_WEB}. {DMX_SEND_WEB}. Destinations and cue actions
          stay editable here; listen and send stay on desktop. LTC and MTC stay
          in Window → Timecode…
        </p>
      ) : (
        <p className="network-io-lead">
          Art-Net TimeCode UDP 6454 and ETC sACN 0xD5. Chase and generate stay
          in Window → Timecode…
        </p>
      )}

      <p className="network-io-lead">{NETWORK_TIMECODE_UNCERTIFIED}</p>
      {listenDetail ? (
        <p className="network-io-status" data-testid="network-io-listen">
          {listenDetail}
        </p>
      ) : null}

      <section className="network-io-section" data-testid="network-io-artnet">
        <h3>Art-Net TimeCode</h3>
        <div className="network-io-fields">
          <label className="audio-io-field">
            Host
            <input
              type="text"
              value={binding.artnetHost}
              disabled={disabled}
              aria-label="Art-Net timecode host"
              onChange={(e) => onBindingChange({ artnetHost: e.target.value })}
            />
          </label>
          <label className="audio-io-field">
            Port
            <input
              type="number"
              min={1}
              max={65535}
              value={binding.artnetPort}
              disabled={disabled}
              aria-label="Art-Net UDP port"
              onChange={(e) =>
                onBindingChange({ artnetPort: Number(e.target.value) })
              }
            />
          </label>
        </div>
      </section>

      <section className="network-io-section" data-testid="network-io-sacn">
        <h3>sACN timecode (ETC 0xD5)</h3>
        <p className="network-io-lead">
          Standard sACN has no timecode. This slice reads and writes ETC’s
          0xD5 packet. Empty host uses multicast for the universe (Eos default
          63999).
        </p>
        <div className="network-io-fields">
          <label className="audio-io-field">
            Universe
            <input
              type="number"
              min={1}
              max={63999}
              value={binding.sacnUniverse}
              disabled={disabled}
              aria-label="sACN timecode universe"
              onChange={(e) =>
                onBindingChange({ sacnUniverse: Number(e.target.value) })
              }
            />
          </label>
          <label className="audio-io-field">
            Unicast host
            <input
              type="text"
              value={binding.sacnHost}
              disabled={disabled}
              placeholder="Multicast if empty"
              aria-label="sACN unicast host"
              onChange={(e) => onBindingChange({ sacnHost: e.target.value })}
            />
          </label>
        </div>
      </section>

      <section className="network-io-section" data-testid="network-io-dmx">
        <h3>DMX send</h3>
        <p className="network-io-lead">
          One universe, one trigger channel. Not a lighting programmer or
          fixture patch. sACN DMX uses ANSI E1.31 start code 0x00, not ETC
          timecode 0xD5.
        </p>
        {!desktop ? (
          <p className="network-io-web-note" data-testid="network-io-dmx-web-note">
            {DMX_SEND_WEB}. Program destinations and cue Pulse / Hold / Clear
            here; live Art-Net, sACN, and USB send stay on the desktop app.
          </p>
        ) : null}
        <div className="network-io-fields">
          <label className="audio-io-field">
            Output
            <select
              value={output}
              disabled={disabled}
              aria-label="DMX output path"
              data-testid="network-io-dmx-output"
              onChange={(e) =>
                onBindingChange({
                  dmxOutput: e.target.value as DmxOutputKind,
                })
              }
            >
              <option value="artnet">Art-Net</option>
              <option value="sacn">sACN DMX</option>
              <option value="usb">USB DMX</option>
            </select>
          </label>
          <label className="audio-io-field">
            Channel
            <input
              type="number"
              min={1}
              max={512}
              value={binding.dmxChannel}
              disabled={disabled}
              aria-label="DMX trigger channel"
              onChange={(e) =>
                onBindingChange({ dmxChannel: Number(e.target.value) })
              }
            />
          </label>
          <label className="audio-io-field">
            Value
            <input
              type="number"
              min={0}
              max={255}
              value={binding.dmxValue}
              disabled={disabled}
              aria-label="DMX trigger value"
              onChange={(e) =>
                onBindingChange({ dmxValue: Number(e.target.value) })
              }
            />
          </label>
        </div>

        {output === "artnet" ? (
          <div className="network-io-fields" data-testid="network-io-dmx-artnet">
            <label className="audio-io-field">
              Host
              <input
                type="text"
                value={binding.dmxHost}
                disabled={disabled}
                aria-label="Art-Net DMX host"
                onChange={(e) => onBindingChange({ dmxHost: e.target.value })}
              />
            </label>
            <label className="audio-io-field">
              Universe
              <input
                type="number"
                min={0}
                max={32767}
                value={binding.dmxUniverse}
                disabled={disabled}
                aria-label="Art-Net DMX universe"
                onChange={(e) =>
                  onBindingChange({ dmxUniverse: Number(e.target.value) })
                }
              />
            </label>
          </div>
        ) : null}

        {output === "sacn" ? (
          <div className="network-io-fields" data-testid="network-io-dmx-sacn">
            <label className="audio-io-field">
              Universe
              <input
                type="number"
                min={1}
                max={63999}
                value={binding.sacnDmxUniverse}
                disabled={disabled}
                aria-label="sACN DMX universe"
                onChange={(e) =>
                  onBindingChange({ sacnDmxUniverse: Number(e.target.value) })
                }
              />
            </label>
            <label className="audio-io-field">
              Unicast host
              <input
                type="text"
                value={binding.sacnDmxHost}
                disabled={disabled}
                placeholder="Multicast if empty"
                aria-label="sACN DMX unicast host"
                onChange={(e) =>
                  onBindingChange({ sacnDmxHost: e.target.value })
                }
              />
            </label>
          </div>
        ) : null}

        {output === "usb" ? (
          <div className="network-io-fields" data-testid="network-io-dmx-usb">
            <label className="audio-io-field">
              Adapter
              <select
                value={binding.usbDmxAdapter}
                disabled={disabled}
                aria-label="USB DMX adapter"
                data-testid="network-io-usb-adapter"
                onChange={(e) =>
                  onBindingChange({
                    usbDmxAdapter: e.target.value as UsbDmxAdapter,
                  })
                }
              >
                <option value="pro">DMX USB Pro</option>
                <option value="open">Open DMX</option>
              </select>
            </label>
            <label className="audio-io-field">
              Port
              <select
                value={binding.usbDmxPath}
                disabled={disabled || !desktop}
                aria-label="USB DMX serial port"
                data-testid="network-io-usb-port"
                onChange={(e) =>
                  onBindingChange({ usbDmxPath: e.target.value })
                }
              >
                <option value="">
                  {desktop ? "Pick a serial port" : "Desktop app only"}
                </option>
                {usbPorts.map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.label}
                  </option>
                ))}
                {binding.usbDmxPath &&
                !usbPorts.some((p) => p.path === binding.usbDmxPath) ? (
                  <option value={binding.usbDmxPath}>
                    {binding.usbDmxPath} (saved)
                  </option>
                ) : null}
              </select>
            </label>
            {desktop ? (
              <button
                type="button"
                className="network-io-usb-refresh"
                data-testid="network-io-usb-refresh"
                onClick={onRefreshUsbPorts}
              >
                Refresh ports
              </button>
            ) : null}
            {usbPortsIssue ? (
              <p className="network-io-status network-io-usb-note">{usbPortsIssue}</p>
            ) : desktop && usbPorts.length === 0 ? (
              <p className="network-io-status network-io-usb-note" data-testid="network-io-usb-empty">
                No USB serial ports found. Plug in an Enttec-class adapter and
                refresh.
              </p>
            ) : null}
          </div>
        ) : null}

        <label className="audio-io-field midi-io-dry">
          <input
            type="checkbox"
            checked={binding.dmxDryRun}
            disabled={disabled}
            data-testid="network-io-dmx-dry"
            onChange={(e) => onBindingChange({ dmxDryRun: e.target.checked })}
          />
          Dry-run
        </label>
        <div className="network-io-dmx-actions">
          <button
            type="button"
            data-testid="network-io-dmx-pulse"
            onClick={onPulseDmx}
          >
            Pulse
          </button>
          <button
            type="button"
            data-testid="network-io-dmx-hold"
            onClick={onHoldDmx}
          >
            Hold
          </button>
          <button
            type="button"
            data-testid="network-io-dmx-clear"
            onClick={onClearDmx}
          >
            Clear
          </button>
        </div>
        <p className="network-io-status" data-testid="network-io-dmx-status">
          {dmxStatus ??
            "Dry-run plans the trigger without sending UDP or USB."}
        </p>
      </section>
    </div>
  );
}
