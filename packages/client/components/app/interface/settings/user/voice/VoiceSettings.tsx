import { createMemo, Show } from "solid-js";
import { useMediaDeviceSelect } from "solid-livekit-components";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useDevice } from "@revolt/common";
import { useInstance } from "@revolt/instance";
import {
  isDoubleClickJoinAvailable,
  stoatSinkName,
  useVoice,
} from "@revolt/rtc";
import { useState } from "@revolt/state";
import { ScreenShareQualityName } from "@revolt/state/stores/Voice";

import {
  Field,
  FieldGrid,
  RangeField,
  SelectField,
  SettingsSection,
  SwitchRow,
} from "./controls";

/**
 * zz: Voice & Video page laid out as the VoiceSettings mockup
 */
export function VoiceSettings() {
  const { limits } = useInstance();
  const device = useDevice();
  const { voice } = useState();
  const voiceContext = useVoice();

  const percent = (v: number) => `${Math.round(v * 100)}%`;

  const qualities = voiceContext.getEnabledScreenShareQualities();

  return (
    <div class={page}>
      <SettingsSection title={<Trans>Microphone</Trans>}>
        <FieldGrid>
          <Field label={<Trans>Input device</Trans>}>
            <DeviceSelect kind="audioinput" />
          </Field>
          <Field label={<Trans>Microphone volume</Trans>}>
            <RangeField
              min={0}
              max={3}
              step={0.1}
              value={voice.inputVolume}
              format={percent}
              onInput={(v) => (voice.inputVolume = v)}
            />
          </Field>
        </FieldGrid>
      </SettingsSection>

      <SettingsSection list title={<Trans>Sound processing</Trans>}>
        <SwitchRow
          title={<Trans>Noise suppression</Trans>}
          description={<Trans>Removes keyboard, fan and street noise</Trans>}
          checked={(voice.noiseSupression ?? "disabled") !== "disabled"}
          onChange={(on) =>
            (voice.noiseSupression = on ? "enhanced" : "disabled")
          }
        />
        <SwitchRow
          title={<Trans>Echo cancellation</Trans>}
          description={<Trans>Needed if you play without headphones</Trans>}
          checked={!!voice.echoCancellation}
          onChange={(on) => (voice.echoCancellation = on)}
        />
        <SwitchRow
          title={<Trans>Auto volume</Trans>}
          description={<Trans>Evens out quiet and loud voices</Trans>}
          checked={!!voice.autoGainControl}
          onChange={(on) => (voice.autoGainControl = on)}
        />
      </SettingsSection>

      <SettingsSection title={<Trans>Speakers</Trans>}>
        <FieldGrid>
          <Field label={<Trans>Output device</Trans>}>
            <DeviceSelect kind="audiooutput" />
          </Field>
          <Field label={<Trans>Volume</Trans>}>
            <RangeField
              min={0}
              max={3}
              step={0.1}
              value={voice.outputVolume}
              format={percent}
              onInput={(v) => (voice.outputVolume = v)}
            />
          </Field>
        </FieldGrid>
      </SettingsSection>

      <Show when={limits().video}>
        <SettingsSection title={<Trans>Camera</Trans>}>
          <FieldGrid>
            <Field label={<Trans>Camera</Trans>}>
              <DeviceSelect kind="videoinput" />
            </Field>
          </FieldGrid>
        </SettingsSection>

        <SettingsSection title={<Trans>Screen sharing</Trans>}>
          <FieldGrid>
            <Field label={<Trans>Quality</Trans>}>
              <SelectField
                value={voice.screenShareQuality!}
                options={Object.keys(qualities).map((name) => ({
                  value: name as ScreenShareQualityName,
                  title: String(
                    qualities[name as ScreenShareQualityName]!.fullName,
                  ),
                }))}
                onChange={(q) => (voice.screenShareQuality = q)}
              />
            </Field>
          </FieldGrid>
          <SwitchRow
            title={<Trans>Always Ask for Screen Share Quality</Trans>}
            checked={voice.screenShareQualityAsk}
            onChange={(on) => (voice.screenShareQualityAsk = on)}
          />
        </SettingsSection>
      </Show>

      <Show when={isDoubleClickJoinAvailable(device)}>
        <SettingsSection list title={<Trans>Voice Channels</Trans>}>
          <SwitchRow
            title={<Trans>Join voice channels with a double click</Trans>}
            description={
              <Trans>
                Double-click a voice channel in the channel list to join it
                straight away.
              </Trans>
            }
            checked={voice.joinOnDoubleClick}
            onChange={(on) => (voice.joinOnDoubleClick = on)}
          />
        </SettingsSection>
      </Show>
    </div>
  );
}

/**
 * Device picker for one media kind, remembered in the voice settings
 */
function DeviceSelect(props: { kind: MediaDeviceKind }) {
  const state = useState();
  const { t } = useLingui();
  const media = createMemo(() => useMediaDeviceSelect({ kind: props.kind }));

  const key = () =>
    props.kind === "videoinput"
      ? "preferredVideoDevice"
      : props.kind === "audioinput"
        ? "preferredAudioInputDevice"
        : "preferredAudioOutputDevice";

  const options = createMemo(() => {
    const devices = media()
      .devices()
      // hide our own virtual sink
      .filter((d) => d.label.split(":").pop() !== stoatSinkName);
    const def = devices.find((d) => d.deviceId === "default");
    return [
      { value: "default", title: def?.label || t`Default` },
      ...devices
        .filter((d) => d.deviceId !== "default")
        .map((d) => ({ value: d.deviceId, title: d.label || d.deviceId })),
    ];
  });

  return (
    <SelectField
      value={state.voice[key()] ?? "default"}
      options={options()}
      onChange={(id) => {
        const m = media();
        if (id !== "default" && !m.devices().some((d) => d.deviceId === id))
          return;
        // video cannot switch to "default" live; it applies on next start
        if (props.kind !== "videoinput" || id !== "default")
          m.setActiveMediaDevice(id);
        state.voice[key()] = id === "default" ? undefined : id;
      }}
    />
  );
}

const page = css({
  display: "flex",
  flexDirection: "column",
  gap: "26px",
  // zz: MobileSettings mockup: 22px between groups
  _phone: { gap: "22px" },
});
