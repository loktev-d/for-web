import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { VideoTrack } from "solid-livekit-components";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useState } from "@revolt/state";
import { ScreenShareQualityName } from "@revolt/state/stores/Voice";
import { Dialog, DialogProps } from "@revolt/ui";

import { Modals } from "../types";

import { CheckRow, QualityPills, SoundSwitch } from "./streamControls";

/**
 * Stream settings after the browser's own picker
 *
 * zz: restyled to match the Stoyak stream picker
 */
export function ScreenShareSettingsModal(
  props: DialogProps & Modals & { type: "screen_share_settings" },
) {
  const { voice } = useState();
  const { t } = useLingui();

  const [quality, setQuality] = createSignal<ScreenShareQualityName>(
    voice.screenShareQuality || "low",
  );
  const [audio, setAudio] = createSignal(props.audio && voice.screenShareAudio);
  const [dontAsk, setDontAsk] = createSignal(false);

  function onSubmit() {
    if (dontAsk()) {
      voice.screenShareQuality = quality();
      voice.screenShareQualityAsk = false;
      voice.screenShareAudio = audio();
    }

    props.callback(quality(), audio() && props.audio);
    props.onClose();
  }

  return (
    <Dialog
      minWidth={560}
      show={props.show}
      onClose={() => {
        props.onCancel();
        props.onClose();
      }}
      title={t`Stream settings`}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Go live</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
        },
      ]}
    >
      <Body>
        <div class={preview}>
          <VideoTrack
            trackRef={props.trackReference}
            style={{
              width: "100%",
              height: "100%",
              "object-fit": "contain",
              display: "block",
            }}
          />
          <span class={previewBadge}>
            <Trans>Preview</Trans>
          </span>
        </div>

        <QualityPills
          qualities={props.qualities}
          value={quality()}
          onChange={setQuality}
        />

        <SoundSwitch
          on={audio()}
          unavailable={!props.audio}
          onToggle={() => setAudio((v) => !v)}
        />

        <CheckRow on={dontAsk()} onToggle={() => setDontAsk((v) => !v)}>
          <Trans>Remember and don't ask again</Trans>
        </CheckRow>
      </Body>
    </Dialog>
  );
}

const Body = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    minWidth: 0,
  },
});

const preview = css({
  position: "relative",
  aspectRatio: "16 / 9",
  maxHeight: "300px",
  borderRadius: "10px",
  overflow: "hidden",
  background: "var(--md-sys-color-surface-container-lowest)",
  border: "1px solid var(--md-sys-color-outline-variant)",
});

const previewBadge = css({
  position: "absolute",
  left: "10px",
  top: "10px",
  padding: "3px 8px",
  borderRadius: "6px",
  fontSize: "11px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface)",
  background: "rgba(11, 12, 14, 0.72)",
});
