import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useState } from "@revolt/state";
import { DialogProps } from "@revolt/ui";

import { Modals } from "../types";

import {
  CheckRow,
  StreamDialog,
  StreamSettings,
  createQuality,
} from "./streamControls";

/**
 * Stream settings after the browser's own picker
 *
 * zz: same frame and settings panel as the Stoyak stream picker
 */
export function ScreenShareSettingsModal(
  props: DialogProps & Modals & { type: "screen_share_settings" },
) {
  const { voice } = useState();
  const { t } = useLingui();

  const quality = createQuality(
    () => props.qualities,
    voice.screenShareQuality,
  );
  // eslint-disable-next-line solid/reactivity
  const [audio, setAudio] = createSignal(props.audio && voice.screenShareAudio);
  const [dontAsk, setDontAsk] = createSignal(false);

  function cancel() {
    props.onCancel();
    props.onClose();
  }

  function start() {
    if (dontAsk()) {
      voice.screenShareQuality = quality.name();
      voice.screenShareQualityAsk = false;
      voice.screenShareAudio = audio();
    }

    props.callback(quality.name(), audio() && props.audio);
    props.onClose();
  }

  return (
    <StreamDialog
      show={props.show}
      title={<Trans>Stream settings</Trans>}
      onCancel={cancel}
      onStart={start}
    >
      <div class={preview}>
        <video
          muted
          autoplay
          playsinline
          ref={(el) => {
            el.srcObject = new MediaStream([props.preview]);
          }}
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

      <StreamSettings
        quality={quality}
        audio={audio()}
        audioUnavailable={!props.audio}
        onToggleAudio={() => setAudio((v) => !v)}
        audioLabel={t`Sound of what you share`}
      />

      <CheckRow on={dontAsk()} onToggle={() => setDontAsk((v) => !v)}>
        <Trans>Remember and don't ask again</Trans>
      </CheckRow>
    </StreamDialog>
  );
}

const preview = css({
  position: "relative",
  margin: "2px 20px 14px",
  aspectRatio: "16 / 9",
  maxHeight: "320px",
  borderRadius: "10px",
  overflow: "hidden",
  background: "#000",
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
