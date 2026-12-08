import { For, Show, createMemo, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useState } from "@revolt/state";
import { DialogProps, Symbol } from "@revolt/ui";

import { Modals } from "../types";

import { StreamDialog, StreamSettings, createQuality } from "./streamControls";

/**
 * zz: Stoyak stream picker (desktop app), as in the SharePicker mockup:
 * windows / screens tabs, two columns of sources, a dark settings panel
 * (quality, frame rate, sound) and a footer with the action buttons
 */
export function ScreenSharePickerModal(
  props: DialogProps & Modals & { type: "screen_share_picker" },
) {
  const { voice } = useState();
  const { t } = useLingui();

  const windows = createMemo(() =>
    props.sources.filter((source) => !source.isFullScreen),
  );
  const screens = createMemo(() =>
    props.sources.filter((source) => source.isFullScreen),
  );

  // games are windows, so start there unless there are none
  const [tab, setTab] = createSignal<"windows" | "screens">(
    // eslint-disable-next-line solid/reactivity
    windows().length ? "windows" : "screens",
  );
  const list = () => (tab() === "windows" ? windows() : screens());

  const [picked, setPicked] = createSignal(list()[0]?.idx);
  const [broken, setBroken] = createSignal(new Set<number>());

  const quality = createQuality(
    () => props.qualities,
    voice.screenShareQuality,
  );
  const [audio, setAudio] = createSignal(voice.screenShareAudio);

  function switchTab(next: "windows" | "screens") {
    setTab(next);
    setPicked(list()[0]?.idx);
  }

  function cancel() {
    props.onCancel();
    props.onClose();
  }

  function start() {
    const idx = picked();
    if (idx === undefined) return;
    props.callback(idx, quality.name(), audio());
    props.onClose();
  }

  return (
    <StreamDialog
      show={props.show}
      title={<Trans>What to show</Trans>}
      onCancel={cancel}
      onStart={start}
      canStart={picked() !== undefined}
    >
      <div role="tablist" class={tabs}>
        <button
          type="button"
          role="tab"
          aria-selected={tab() === "windows"}
          class={tabButton}
          onClick={() => switchTab("windows")}
        >
          <Trans>Windows</Trans>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab() === "screens"}
          class={tabButton}
          onClick={() => switchTab("screens")}
        >
          <Trans>Screens</Trans>
        </button>
      </div>

      <div class={grid}>
        <For each={list()}>
          {(source) => (
            <button
              type="button"
              aria-pressed={picked() === source.idx}
              class={card}
              onClick={() => setPicked(source.idx)}
              onDblClick={() => {
                setPicked(source.idx);
                start();
              }}
            >
              <span class={icon}>
                <Show
                  when={source.image && !broken().has(source.idx)}
                  fallback={
                    <Symbol size={22}>
                      {source.isFullScreen ? "desktop_windows" : "web_asset"}
                    </Symbol>
                  }
                >
                  <img
                    src={source.image}
                    alt=""
                    class={iconImage}
                    // zz: Windows may give an empty icon for a busy window
                    onError={() =>
                      setBroken((set) => new Set(set).add(source.idx))
                    }
                  />
                </Show>
              </span>
              <span class={cardText}>
                <span class={cardTitle}>{source.name}</span>
                <span class={cardSub}>
                  {source.isFullScreen ? t`Whole screen` : t`App window`}
                </span>
              </span>
            </button>
          )}
        </For>
        <Show when={!list().length}>
          <span class={empty}>
            <Trans>Nothing to show here</Trans>
          </span>
        </Show>
      </div>

      <StreamSettings
        quality={quality}
        audio={audio()}
        onToggleAudio={() => setAudio((v) => !v)}
        audioLabel={
          tab() === "windows"
            ? t`Computer sound, without this call`
            : t`All computer sound, without this call`
        }
      />
    </StreamDialog>
  );
}

const tabs = css({
  display: "flex",
  gap: "4px",
  padding: "0 20px",
});

const tabButton = css({
  height: "34px",
  paddingInline: "14px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 500,
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": { color: "var(--md-sys-color-on-surface)" },
  "&[aria-selected=true]": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
});

const grid = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "8px",
  padding: "14px 20px",
  minHeight: "236px",
  maxHeight: "40vh",
  overflowY: "auto",
  alignContent: "start",
});

const card = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "64px",
  minWidth: 0,
  paddingInline: "12px",
  borderRadius: "10px",
  border: "1px solid transparent",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container)",
  "&:hover": { borderColor: "var(--md-sys-color-outline-variant)" },
  "&[aria-pressed=true]": {
    borderColor: "var(--md-sys-color-primary)",
    background:
      "color-mix(in srgb, var(--md-sys-color-primary) 10%, var(--md-sys-color-surface-container-high))",
  },
});

const icon = css({
  flexShrink: 0,
  width: "40px",
  height: "40px",
  display: "grid",
  placeItems: "center",
  borderRadius: "9px",
  overflow: "hidden",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "var(--md-sys-color-surface-container-highest)",
});

const iconImage = css({
  width: "28px",
  height: "28px",
  objectFit: "contain",
});

const cardText = css({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
});

const cardTitle = css({
  fontWeight: 600,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const cardSub = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const empty = css({
  gridColumn: "1 / -1",
  padding: "16px 4px",
  fontSize: "13px",
  color: "var(--md-sys-color-outline)",
});
