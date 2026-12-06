import { For, JSX, Show, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { ScreenShareQualityName } from "@revolt/state/stores/Voice";
import { Dialog, Symbol } from "@revolt/ui";

/**
 * zz: pieces shared by the stream picker (desktop) and the stream settings
 * dialog (browser), laid out like the SharePicker mockup
 */

/**
 * Resolution × frame rate of every preset we can split into the two rows
 */
const PRESETS: Partial<Record<ScreenShareQualityName, [number, number]>> = {
  low: [720, 30],
  low60: [720, 60],
  high: [1080, 30],
  high60: [1080, 60],
};

/**
 * Quality state split into "resolution" and "frame rate" rows
 */
export function createQuality(
  available: () => { name: string }[],
  saved: ScreenShareQualityName | undefined,
) {
  const names = () =>
    available()
      .map((q) => q.name as ScreenShareQualityName)
      .filter((name) => PRESETS[name]);

  const initial =
    saved && PRESETS[saved] && names().includes(saved)
      ? saved
      : names().includes("high60")
        ? "high60"
        : (names()[0] ?? "low");

  const [res, setRes] = createSignal(PRESETS[initial]?.[0] ?? 720);
  const [fps, setFps] = createSignal(PRESETS[initial]?.[1] ?? 30);

  const resolutions = () => [...new Set(names().map((n) => PRESETS[n]![0]))];
  const rates = () => [
    ...new Set(
      names()
        .filter((n) => PRESETS[n]![0] === res())
        .map((n) => PRESETS[n]![1]),
    ),
  ];

  const name = (): ScreenShareQualityName =>
    names().find((n) => PRESETS[n]![0] === res() && PRESETS[n]![1] === fps()) ??
    names().find((n) => PRESETS[n]![0] === res()) ??
    "low";

  return {
    res,
    fps,
    resolutions,
    rates,
    name,
    pickRes(value: number) {
      setRes(value);
      // keep the frame rate if this resolution has it, else take the first
      if (!rates().includes(fps())) setFps(rates()[0] ?? 30);
    },
    pickFps: setFps,
  };
}

export type Quality = ReturnType<typeof createQuality>;

/**
 * Dialog frame: title + close, body, footer note + buttons
 */
export function StreamDialog(props: {
  show?: boolean;
  title: JSX.Element;
  onCancel: () => void;
  onStart: () => void;
  canStart?: boolean;
  children: JSX.Element;
}) {
  const { t } = useLingui();

  return (
    <Dialog
      show={!!props.show}
      onClose={() => props.onCancel()}
      minWidth={720}
      padding={0}
    >
      <div class={frame}>
        <div class={header}>
          <h2 class={title}>{props.title}</h2>
          <button
            type="button"
            class={close}
            aria-label={t`Close`}
            onClick={() => props.onCancel()}
          >
            <Symbol size={20}>close</Symbol>
          </button>
        </div>

        {props.children}

        <div class={footer}>
          <span class={note}>
            <Trans>H.264 video, usually encoded by the graphics card</Trans>
          </span>
          <button
            type="button"
            class={secondaryButton}
            onClick={() => props.onCancel()}
          >
            <Trans>Cancel</Trans>
          </button>
          <button
            type="button"
            class={primaryButton}
            disabled={props.canStart === false}
            onClick={() => props.onStart()}
          >
            <Trans>Go live</Trans>
          </button>
        </div>
      </div>
    </Dialog>
  );
}

/**
 * Dark panel with the quality, frame rate and sound rows
 */
export function StreamSettings(props: {
  quality: Quality;
  audio: boolean;
  onToggleAudio: () => void;
  audioUnavailable?: boolean;
  audioLabel: string;
}) {
  const { t } = useLingui();

  return (
    <div class={panel}>
      <div class={row}>
        <span class={rowLabel}>
          <Trans>Quality</Trans>
        </span>
        <div role="radiogroup" aria-label={t`Quality`} class={pills}>
          <For each={props.quality.resolutions()}>
            {(value) => (
              <button
                type="button"
                role="radio"
                aria-checked={props.quality.res() === value}
                class={pill}
                onClick={() => props.quality.pickRes(value)}
              >
                {value}p
              </button>
            )}
          </For>
        </div>
      </div>

      <div class={row}>
        <span class={rowLabel}>
          <Trans>Frame rate</Trans>
        </span>
        <div role="radiogroup" aria-label={t`Frame rate`} class={pills}>
          <For each={props.quality.rates()}>
            {(value) => (
              <button
                type="button"
                role="radio"
                aria-checked={props.quality.fps() === value}
                class={pill}
                onClick={() => props.quality.pickFps(value)}
              >
                {value}
              </button>
            )}
          </For>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        class={switchRow}
        aria-checked={props.audio && !props.audioUnavailable}
        aria-disabled={props.audioUnavailable}
        onClick={() => !props.audioUnavailable && props.onToggleAudio()}
      >
        <span class={rowLabel}>
          <Trans>Sound</Trans>
        </span>
        <span class={track} data-on={props.audio && !props.audioUnavailable}>
          <span class={knob} />
        </span>
        <span class={switchText}>
          <Show
            when={!props.audioUnavailable}
            fallback={t`The browser can't share sound from this source`}
          >
            {props.audio ? props.audioLabel : t`No sound`}
          </Show>
        </span>
      </button>
    </div>
  );
}

/**
 * Small checkbox row, e.g. "don't ask again"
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

const frame = css({
  display: "flex",
  flexDirection: "column",
  color: "var(--md-sys-color-on-surface)",
  fontSize: "14px",
});

const header = css({
  display: "flex",
  alignItems: "center",
  padding: "18px 20px 12px",
});

const title = css({
  margin: 0,
  fontSize: "18px",
  fontWeight: 600,
});

const close = css({
  marginLeft: "auto",
  width: "34px",
  height: "34px",
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container)",
  },
});

const footer = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "16px 20px 18px",
});

const note = css({
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
  marginRight: "auto",
});

const baseButton = {
  height: "40px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "14px",
} as const;

const secondaryButton = css({
  ...baseButton,
  paddingInline: "16px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  "&:hover": { background: "var(--md-sys-color-surface-bright)" },
});

const primaryButton = css({
  ...baseButton,
  paddingInline: "18px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-primary)",
  background: "var(--md-sys-color-primary)",
  "&:hover": { background: "var(--md-sys-color-primary-fixed)" },
  "&:disabled": { opacity: 0.5, cursor: "not-allowed" },
});

const panel = css({
  margin: "0 20px",
  padding: "14px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container-lowest)",
  display: "flex",
  flexDirection: "column",
  gap: "14px",
});

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
});

const rowLabel = css({
  width: "92px",
  flexShrink: 0,
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const pills = css({
  display: "flex",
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
  "&:hover": { borderColor: "var(--md-sys-color-outline)" },
  "&[aria-checked=true]": {
    color: "var(--md-sys-color-on-primary)",
    background: "var(--md-sys-color-primary)",
    borderColor: "var(--md-sys-color-primary)",
  },
});

const switchRow = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: 0,
  border: 0,
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  color: "var(--md-sys-color-on-surface)",
  background: "transparent",
  "&[aria-disabled=true]": { cursor: "default" },
});

const switchText = css({
  fontSize: "13px",
});

const track = css({
  flexShrink: 0,
  position: "relative",
  width: "40px",
  height: "24px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-bright)",
  transition: "background var(--transitions-fast)",
  "&[data-on=true]": { background: "var(--md-sys-color-primary)" },
  "&[data-on=true] > span": {
    left: "19px",
    background: "var(--md-sys-color-on-primary)",
  },
});

const knob = css({
  position: "absolute",
  top: "3px",
  left: "3px",
  width: "18px",
  height: "18px",
  borderRadius: "50%",
  background: "var(--md-sys-color-on-surface-variant)",
  transition: "left var(--transitions-fast)",
});

const checkRow = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  alignSelf: "flex-start",
  margin: "12px 20px 0",
  padding: 0,
  border: 0,
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": { color: "var(--md-sys-color-on-surface)" },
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
