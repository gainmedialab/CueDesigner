/**
 * Window → Art-Net / sACN… — network timecode destinations and thin Art-Net DMX.
 * Chase / generate pickers stay in Window → Timecode….
 */
import type { NetworkIoBinding } from "@cuedesigner/core";
import {
  NETWORK_TIMECODE_UNCERTIFIED,
  NETWORK_TIMECODE_WEB,
} from "@cuedesigner/core";

export interface NetworkIoPanelProps {
  open: boolean;
  desktop: boolean;
  focused: boolean;
  binding: NetworkIoBinding;
  disabled?: boolean;
  listenDetail: string | null;
  dmxStatus: string | null;
  onClose: () => void;
  onBindingChange: (patch: Partial<NetworkIoBinding>) => void;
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
  onClose,
  onBindingChange,
  onPulseDmx,
  onHoldDmx,
  onClearDmx,
}: NetworkIoPanelProps) {
  if (!open) return null;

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
          {NETWORK_TIMECODE_WEB}. Destinations stay editable here; listen and
          send stay on desktop. LTC and MTC stay in Window → Timecode…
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
        <h3>Art-Net DMX send</h3>
        <p className="network-io-lead">
          One universe, one trigger channel. Not a lighting programmer or
          fixture patch. sACN DMX is not in this slice.
        </p>
        <div className="network-io-fields">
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
          {dmxStatus ?? "Dry-run plans the trigger without sending UDP."}
        </p>
      </section>
    </div>
  );
}
