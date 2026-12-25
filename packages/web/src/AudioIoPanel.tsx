/**
 * Window → Audio I/O… — four desktop slots for LTC / playback routing.
 * Web keeps existing single-device Timecode pickers and documents setSinkId
 * limits. E4–E6: sample-rate lock warnings, mid-show switch refusal, docs.
 */
import {
  AUDIO_IO_SLOT_LABELS,
  AUDIO_IO_SLOTS,
  AUDIO_IO_SYNC_CRITICAL_COPY,
  AUDIO_IO_WEB_LIMITS_COPY,
  formatAudioIoSampleRateHz,
  missingAudioIoMessage,
  type AudioIoMachinePrefs,
  type AudioIoProjectOverrides,
  type AudioIoSlotId,
  type ResolvedAudioIoSlot,
} from "@cuedesigner/core";

export interface AudioIoDeviceOption {
  deviceId: string;
  label: string;
}

export interface AudioIoPanelProps {
  open: boolean;
  desktop: boolean;
  focused: boolean;
  machine: AudioIoMachinePrefs;
  project: AudioIoProjectOverrides | undefined;
  resolved: Record<AudioIoSlotId, ResolvedAudioIoSlot>;
  inputs: AudioIoDeviceOption[];
  outputs: AudioIoDeviceOption[];
  loading: boolean;
  devicesLocked: boolean;
  switchLockMessage: string | null;
  sampleRates: Partial<Record<AudioIoSlotId, number | null>>;
  sampleRateWarnings: string[];
  sampleRateBusy: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onMachineSlot: (
    slot: AudioIoSlotId,
    patch: { deviceId?: string; label?: string; latencyMs?: number },
  ) => void;
  onProjectOverride: (
    slot: AudioIoSlotId,
    enabled: boolean,
    deviceId?: string,
    label?: string,
  ) => void;
  onProjectLatency: (slot: AudioIoSlotId, latencyMs: number | null) => void;
}

function devicesForSlot(
  slot: AudioIoSlotId,
  inputs: AudioIoDeviceOption[],
  outputs: AudioIoDeviceOption[],
): AudioIoDeviceOption[] {
  return slot === "ltcIn" || slot === "playIn" ? inputs : outputs;
}

export function AudioIoPanel({
  open,
  desktop,
  focused,
  machine,
  project,
  resolved,
  inputs,
  outputs,
  loading,
  devicesLocked,
  switchLockMessage,
  sampleRates,
  sampleRateWarnings,
  sampleRateBusy,
  onClose,
  onRefresh,
  onMachineSlot,
  onProjectOverride,
  onProjectLatency,
}: AudioIoPanelProps) {
  if (!open) return null;

  return (
    <div
      id="audio-io-panel"
      className={`audio-io-panel${focused ? " focused" : ""}`}
      role="dialog"
      aria-label="Audio I/O"
      aria-modal="false"
      data-testid="audio-io-panel"
    >
      <div className="timecode-panel-header">
        <h2>Audio I/O</h2>
        <button
          type="button"
          className="timecode-panel-close"
          title="Close Audio I/O"
          aria-label="Close Audio I/O"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {!desktop ? (
        <p className="audio-io-web-note" data-testid="audio-io-web-note">
          {AUDIO_IO_WEB_LIMITS_COPY}
        </p>
      ) : (
        <>
          <p className="audio-io-lead">
            Four slots for this machine. Leave a slot on Default to keep the
            current single-device behavior. Project overrides travel with the
            .socd and fall back here when a saved device is missing.
          </p>
          <p className="audio-io-lead" data-testid="audio-io-sync-copy">
            {AUDIO_IO_SYNC_CRITICAL_COPY}
          </p>
          {switchLockMessage ? (
            <p
              className="audio-io-lock"
              data-testid="audio-io-switch-lock"
            >
              {switchLockMessage}
            </p>
          ) : null}
          {sampleRateWarnings.map((warning) => (
            <p
              key={warning}
              className="audio-io-rate-warn"
              data-testid="audio-io-sample-rate-warn"
            >
              {warning}
            </p>
          ))}
          <div className="audio-io-toolbar">
            <button
              type="button"
              className="sync-refresh-btn"
              disabled={loading}
              title="Re-enumerate audio inputs and outputs"
              onClick={onRefresh}
            >
              {loading ? "…" : "↻ Refresh devices"}
            </button>
          </div>
          <div className="audio-io-slots">
            {AUDIO_IO_SLOTS.map((slot) => {
              const machineSlot = machine.slots[slot];
              const override = project?.slots?.[slot];
              const overrideOn = Boolean(override?.deviceId);
              const devices = devicesForSlot(slot, inputs, outputs);
              const resolvedSlot = resolved[slot];
              const missing = missingAudioIoMessage(resolvedSlot);
              const latencyValue =
                override?.latencyMs != null
                  ? override.latencyMs
                  : machineSlot.latencyMs;
              const rateLabel =
                slot === "playIn" && !resolvedSlot.deviceId
                  ? "Optional — not opened"
                  : sampleRateBusy
                    ? "Reading rate…"
                    : formatAudioIoSampleRateHz(sampleRates[slot] ?? null);
              return (
                <section
                  key={slot}
                  className={`audio-io-slot${resolvedSlot.missing ? " missing" : ""}`}
                  data-testid={`audio-io-slot-${slot}`}
                >
                  <h3>
                    {AUDIO_IO_SLOT_LABELS[slot]}
                    {slot === "playIn" ? (
                      <span className="audio-io-optional"> optional</span>
                    ) : null}
                  </h3>
                  <label className="audio-io-field">
                    This machine
                    <select
                      value={machineSlot.deviceId}
                      disabled={devicesLocked}
                      aria-label={`${AUDIO_IO_SLOT_LABELS[slot]} machine device`}
                      title={
                        devicesLocked && switchLockMessage
                          ? switchLockMessage
                          : undefined
                      }
                      onChange={(e) => {
                        const id = e.target.value;
                        const label =
                          devices.find((d) => d.deviceId === id)?.label ?? "";
                        onMachineSlot(slot, { deviceId: id, label });
                      }}
                    >
                      <option value="">Default (existing path)</option>
                      {devices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label}
                        </option>
                      ))}
                      {machineSlot.deviceId &&
                      !devices.some((d) => d.deviceId === machineSlot.deviceId) ? (
                        <option value={machineSlot.deviceId}>
                          Missing: {machineSlot.label || machineSlot.deviceId}
                        </option>
                      ) : null}
                    </select>
                  </label>
                  <label className="audio-io-override">
                    <input
                      type="checkbox"
                      checked={overrideOn}
                      disabled={devicesLocked}
                      aria-label={`${AUDIO_IO_SLOT_LABELS[slot]} project override`}
                      onChange={(e) => {
                        if (!e.target.checked) {
                          onProjectOverride(slot, false);
                          return;
                        }
                        const id =
                          resolvedSlot.deviceId ||
                          machineSlot.deviceId ||
                          devices[0]?.deviceId ||
                          "";
                        const label =
                          devices.find((d) => d.deviceId === id)?.label ??
                          machineSlot.label;
                        onProjectOverride(slot, true, id, label);
                      }}
                    />
                    This project
                  </label>
                  {overrideOn ? (
                    <label className="audio-io-field">
                      Project device
                      <select
                        value={override?.deviceId ?? ""}
                        disabled={devicesLocked}
                        aria-label={`${AUDIO_IO_SLOT_LABELS[slot]} project device`}
                        onChange={(e) => {
                          const id = e.target.value;
                          const label =
                            devices.find((d) => d.deviceId === id)?.label ?? "";
                          onProjectOverride(slot, true, id, label);
                        }}
                      >
                        {devices.map((d) => (
                          <option key={d.deviceId} value={d.deviceId}>
                            {d.label}
                          </option>
                        ))}
                        {override?.deviceId &&
                        !devices.some((d) => d.deviceId === override.deviceId) ? (
                          <option value={override.deviceId}>
                            Missing: {override.label || override.deviceId}
                          </option>
                        ) : null}
                      </select>
                    </label>
                  ) : null}
                  <label className="audio-io-field audio-io-latency">
                    Latency ms
                    <input
                      type="number"
                      min={-500}
                      max={500}
                      step={1}
                      value={latencyValue}
                      aria-label={`${AUDIO_IO_SLOT_LABELS[slot]} latency milliseconds`}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (overrideOn) onProjectLatency(slot, n);
                        else onMachineSlot(slot, { latencyMs: n });
                      }}
                    />
                  </label>
                  <p
                    className="audio-io-rate"
                    data-testid={`audio-io-rate-${slot}`}
                  >
                    Sample rate {rateLabel}
                  </p>
                  {missing ? (
                    <p
                      className="audio-io-missing"
                      data-testid={`audio-io-missing-${slot}`}
                    >
                      {missing}
                    </p>
                  ) : null}
                </section>
              );
            })}
          </div>
          <p className="audio-io-caveat">
            Latency is millisecond compensation on LTC chase and playback
            timing. It does not provide sample-accurate multi-device sync.
            Lock every assigned device to the same sample rate before the
            show. Device switches stay locked in Show Mode and while the show
            is playing, chasing, or generate-armed.
          </p>
        </>
      )}
    </div>
  );
}
