import { createSignal } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { RangeField } from "@revolt/app/interface/settings/user/voice/controls";
import { useState } from "@revolt/state";
import { Dialog, DialogProps } from "@revolt/ui";

import { Modals } from "../types";

/**
 * Pick a custom avatar corner radius (0-50%)
 *
 * zz: redesigned: a 72px preview tile with the value under it, the
 * settings range slider full width below
 */
export function AvatarRadiusModal(
  props: DialogProps & Modals & { type: "avatar_radius" },
) {
  const state = useState();

  const [roundness, setRoundness] = createSignal(state.theme.avatarRadius);

  function onSubmit() {
    state.theme.avatarRadius = roundness();
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Choose radius</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Use</Trans>,
          onClick: () => {
            onSubmit();
            return true;
          },
        },
      ]}
    >
      <div class={body}>
        <div class={preview}>
          <div
            class={shape}
            style={{ "border-radius": `${roundness()}%` }}
            aria-hidden="true"
          />
          <span class={valueLabel}>{roundness()}%</span>
        </div>
        <div class={slider}>
          <RangeField
            min={0}
            max={50}
            step={1}
            value={roundness()}
            format={(value) => `${value}%`}
            onInput={setRoundness}
          />
        </div>
      </div>
    </Dialog>
  );
}

const body = css({
  display: "flex",
  flexDirection: "column",
  gap: "14px",
});

const preview = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "8px",
  padding: "16px",
  borderRadius: "10px",
  background: "var(--md-sys-color-surface-container-lowest)",
});

const shape = css({
  width: "72px",
  height: "72px",
  overflow: "hidden",
  background: "var(--md-sys-color-primary)",
});

const valueLabel = css({
  fontSize: "13px",
  fontVariantNumeric: "tabular-nums",
  color: "var(--md-sys-color-on-surface-variant)",
});

// zz: RangeField has no width of its own
const slider = css({
  "& input": { width: "100%" },
});
