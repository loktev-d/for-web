import { For, JSX } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { ScreenShareQualityName } from "@revolt/state/stores/Voice";
import { Symbol } from "@revolt/ui";

/**
 * zz: pieces shared by the stream picker (desktop) and the stream settings
 * dialog (browser), so both look the same
 */

/**
 * Quality presets as a row of pills
 */
export function QualityPills(props: {
  qualities: { name: string; fullName: string }[];
  value: ScreenShareQualityName;
  onChange: (name: ScreenShareQualityName) => void;
}) {
  const { t } = useLingui();

  const labelFor = (name: string, fallback: string) => {
    switch (name) {
      case "low":
        return t`720p · 30 fps`;
      case "high":
        return t`1080p · 30 fps`;
      case "high60":
        return t`1080p · 60 fps`;
      case "text":
        return t`Sharp text · 5 fps`;
      default:
        return fallback;
    }
  };

  return (
    <div class={section}>
      <span class={sectionLabel}>
        <Trans>Quality</Trans>
      </span>
      <div class={pills}>
        <For each={props.qualities}>
          {(q) => (
            <button
              type="button"
              class={pill}
              aria-pressed={props.value === q.name}
              onClick={() => props.onChange(q.name as ScreenShareQualityName)}
            >
              {labelFor(q.name, q.fullName)}
            </button>
          )}
        </For>
      </div>
    </div>
  );
}

/**
 * Stream sound switch; shows a note instead when sound can't be shared
 */
export function SoundSwitch(props: {
  on: boolean;
  onToggle: () => void;
  unavailable?: boolean;
}) {
  const { t } = useLingui();

  return (
    <button
      type="button"
      class={row}
      role="switch"
      aria-checked={props.on && !props.unavailable}
      aria-disabled={props.unavailable}
      onClick={() => !props.unavailable && props.onToggle()}
    >
      <Symbol size={20}>
        {props.on && !props.unavailable ? "volume_up" : "volume_off"}
      </Symbol>
      <span class={rowText}>
        <span>
          <Trans>Stream sound</Trans>
        </span>
        <span class={hint}>
          {props.unavailable
            ? t`This browser can't share sound from this source`
            : props.on
              ? t`Viewers hear your computer, but not this call`
              : t`Viewers only see the picture`}
        </span>
      </span>
      <span class={track} data-on={props.on && !props.unavailable}>
        <span class={knob} />
      </span>
    </button>
  );
}

/**
 * Small switch row, e.g. "don't ask again"
 */
export function CheckRow(props: {
  on: boolean;
  onToggle: () => void;
  children: JSX.Element;
}) {
  return (
    <button
      type="button"
      class={checkRow}
      role="checkbox"
      aria-checked={props.on}
      onClick={() => props.onToggle()}
    >
      <span class={box} data-on={props.on}>
        <Symbol size={14}>check</Symbol>
      </span>
      {props.children}
    </button>
  );
}

export const section = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
});

export const sectionLabel = css({
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-outline)",
});

const pills = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "6px",
});

const pill = css({
  height: "32px",
  paddingInline: "12px",
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 500,
  color: "var(--md-sys-color-on-surface)",
  background: "transparent",
  border: "1px solid var(--md-sys-color-outline-variant)",
  "&:hover": {
    borderColor: "var(--md-sys-color-outline)",
  },
  "&[aria-pressed=true]": {
    color: "var(--md-sys-color-on-primary)",
    background: "var(--md-sys-color-primary)",
    borderColor: "var(--md-sys-color-primary)",
  },
});

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "12px",
  border: 0,
  borderRadius: "10px",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-lowest)",
  "&[aria-disabled=true]": {
    cursor: "default",
    color: "var(--md-sys-color-on-surface-variant)",
  },
});

const rowText = css({
  display: "flex",
  flexDirection: "column",
  flexGrow: 1,
  gap: "2px",
});

const hint = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const track = css({
  flexShrink: 0,
  position: "relative",
  width: "36px",
  height: "20px",
  borderRadius: "10px",
  background: "var(--md-sys-color-surface-bright)",
  transition: "background var(--transitions-fast)",
  "&[data-on=true]": {
    background: "var(--md-sys-color-primary)",
  },
  "&[data-on=true] > span": {
    left: "19px",
    background: "var(--md-sys-color-on-primary)",
  },
});

const knob = css({
  position: "absolute",
  top: "3px",
  left: "3px",
  width: "14px",
  height: "14px",
  borderRadius: "50%",
  background: "var(--md-sys-color-on-surface-variant)",
  transition: "left var(--transitions-fast)",
});

const checkRow = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  alignSelf: "flex-start",
  padding: "4px 0",
  border: 0,
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": {
    color: "var(--md-sys-color-on-surface)",
  },
});

const box = css({
  width: "18px",
  height: "18px",
  display: "grid",
  placeItems: "center",
  borderRadius: "5px",
  border: "1px solid var(--md-sys-color-outline)",
  color: "transparent",
  "&[data-on=true]": {
    color: "var(--md-sys-color-on-primary)",
    background: "var(--md-sys-color-primary)",
    borderColor: "var(--md-sys-color-primary)",
  },
});
