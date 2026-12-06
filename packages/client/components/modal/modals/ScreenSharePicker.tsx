import { For, Show, createMemo, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useState } from "@revolt/state";
import { ScreenShareQualityName } from "@revolt/state/stores/Voice";
import { Avatar, Dialog, DialogProps, Symbol } from "@revolt/ui";

import { Modals } from "../types";

import { QualityPills, SoundSwitch } from "./streamControls";

/**
 * zz: Stoyak stream picker — windows / screens tabs, source cards,
 * quality pills and a sound switch (see the SharePicker mockup)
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
    windows().length ? "windows" : "screens",
  );
  const list = () => (tab() === "windows" ? windows() : screens());

  const [picked, setPicked] = createSignal<number | undefined>(list()[0]?.idx);

  const qualityNames = () => props.qualities.map((q) => q.name);
  const saved = voice.screenShareQuality;
  const [quality, setQuality] = createSignal<ScreenShareQualityName>(
    saved && qualityNames().includes(saved)
      ? saved
      : ((props.qualities[0]?.name ?? "low") as ScreenShareQualityName),
  );
  const [audio, setAudio] = createSignal(voice.screenShareAudio);

  function switchTab(next: "windows" | "screens") {
    setTab(next);
    setPicked(list()[0]?.idx);
  }

  function start() {
    const idx = picked();
    if (idx === undefined) return false;
    props.callback(idx, quality(), audio());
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
      title={t`Share your screen`}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Go live</Trans>,
          onClick: () => {
            start();
            return false;
          },
        },
      ]}
    >
      <Body>
        <div role="tablist" class={tabs}>
          <button
            role="tab"
            aria-selected={tab() === "windows"}
            class={tabButton}
            onClick={() => switchTab("windows")}
          >
            <Symbol size={18}>web_asset</Symbol>
            <Trans>Windows</Trans>
            <span class={count}>{windows().length}</span>
          </button>
          <button
            role="tab"
            aria-selected={tab() === "screens"}
            class={tabButton}
            onClick={() => switchTab("screens")}
          >
            <Symbol size={18}>desktop_windows</Symbol>
            <Trans>Screens</Trans>
            <span class={count}>{screens().length}</span>
          </button>
        </div>

        <div role="listbox" class={grid}>
          <For each={list()}>
            {(source) => (
              <button
                role="option"
                aria-selected={picked() === source.idx}
                class={card}
                onClick={() => setPicked(source.idx)}
                onDblClick={() => {
                  setPicked(source.idx);
                  start();
                }}
              >
                <Show
                  when={source.image}
                  fallback={
                    <span class={iconFallback}>
                      <Symbol size={22}>
                        {source.isFullScreen ? "desktop_windows" : "web_asset"}
                      </Symbol>
                    </span>
                  }
                >
                  <Avatar
                    src={source.image}
                    fallback={source.name}
                    size={40}
                    shape="rounded-square"
                  />
                </Show>
                <span class={cardName}>{source.name}</span>
              </button>
            )}
          </For>
          <Show when={!list().length}>
            <span class={empty}>
              <Trans>Nothing to show here</Trans>
            </span>
          </Show>
        </div>

        <QualityPills
          qualities={props.qualities}
          value={quality()}
          onChange={setQuality}
        />

        <SoundSwitch on={audio()} onToggle={() => setAudio((v) => !v)} />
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

const tabs = css({
  display: "flex",
  gap: "4px",
  padding: "4px",
  borderRadius: "10px",
  background: "var(--md-sys-color-surface-container-lowest)",
  alignSelf: "flex-start",
});

const tabButton = css({
  display: "flex",
  alignItems: "center",
  gap: "6px",
  height: "32px",
  paddingInline: "12px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 500,
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&[aria-selected=true]": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
});

const count = css({
  fontSize: "11px",
  color: "var(--md-sys-color-outline)",
});

const grid = css({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: "8px",
  maxHeight: "max(30vh, 220px)",
  overflowY: "auto",
  paddingRight: "2px",
});

const card = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minWidth: 0,
  padding: "10px",
  borderRadius: "10px",
  border: "1px solid transparent",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container)",
  "&:hover": {
    borderColor: "var(--md-sys-color-outline-variant)",
  },
  "&[aria-selected=true]": {
    borderColor: "var(--md-sys-color-primary)",
    background:
      "color-mix(in srgb, var(--md-sys-color-primary) 10%, var(--md-sys-color-surface-container-high))",
  },
});

const iconFallback = css({
  flexShrink: 0,
  width: "40px",
  height: "40px",
  display: "grid",
  placeItems: "center",
  borderRadius: "10px",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "var(--md-sys-color-surface-container-highest)",
});

const cardName = css({
  minWidth: 0,
  fontSize: "14px",
  fontWeight: 500,
  lineClamp: 2,
});

const empty = css({
  padding: "16px",
  color: "var(--md-sys-color-outline)",
  fontSize: "13px",
});
