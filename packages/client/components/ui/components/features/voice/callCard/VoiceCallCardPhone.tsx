import { createSignal, onCleanup, Show } from "solid-js";
import { TrackLoop } from "solid-livekit-components";

import { useLingui } from "@lingui/solid/macro";
import { css, cva } from "styled-system/css";

import { useInstance } from "@revolt/instance";
import { InRoom, useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { ParticipantTile } from "./ParticipantTile";

/**
 * zz: phone call screen per the MobileCall mockup: header, stream stage,
 * two-column tiles and a labelled control bar. Collapsed it becomes a
 * 56px bar over the channel chat.
 */
export function VoiceCallCardPhone() {
  const voice = useVoice();

  return (
    <Show when={voice.layout() !== "collapsed"} fallback={<PhoneCallBar />}>
      <div class={screen}>
        <PhoneCallHeader />
        <PhoneParticipants />
        <PhoneCallToolbar />
      </div>
    </Show>
  );
}

/**
 * Round trip to the LiveKit server, refreshed every couple of seconds
 * (same source as the sidebar voice panel)
 */
function createPing() {
  const voice = useVoice();
  const [ping, setPing] = createSignal<number>();
  const timer = setInterval(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rtt = (voice.room() as any)?.engine?.client?.rtt;
    setPing(typeof rtt === "number" && rtt > 0 ? Math.round(rtt) : undefined);
  }, 2000);
  onCleanup(() => clearInterval(timer));
  return ping;
}

function useStatusText() {
  const voice = useVoice();
  const { t } = useLingui();
  const ping = createPing();

  return () => {
    switch (voice.state()) {
      case "CONNECTED":
        return ping() ? t`connected · ${ping()} ms` : t`connected`;
      case "CONNECTING":
        return t`connecting…`;
      case "RECONNECTING":
        return t`reconnecting…`;
      case "DISCONNECTED":
        return t`disconnected`;
      default:
        return "";
    }
  };
}

function PhoneCallHeader() {
  const voice = useVoice();
  const state = useState();
  const { t } = useLingui();
  const status = useStatusText();

  // Back to the channel list, the call keeps going in the floating window
  function minimise() {
    if (voice.layout() === "fullscreen") voice.resetLayout();
    const ad = state.appDrawer();
    if (!ad?.setShown(false)) voice.toggleLayout("collapsed");
  }

  return (
    <header class={header}>
      <button
        type="button"
        class={headerButton({ strong: true })}
        aria-label={t`Minimise call`}
        onClick={minimise}
      >
        <Symbol size={22}>expand_more</Symbol>
      </button>
      <div class={titleColumn}>
        <span class={title}>{voice.channel()?.displayName}</span>
        <span class={statusText({ state: voice.state() as never })}>
          {status()}
        </span>
      </div>
      <button
        type="button"
        class={headerButton()}
        aria-label={t`Channel chat`}
        onClick={() => {
          if (voice.layout() === "fullscreen") voice.resetLayout();
          voice.toggleLayout("collapsed");
        }}
      >
        <Symbol size={20}>chat_bubble</Symbol>
      </button>
    </header>
  );
}

function PhoneParticipants() {
  const voice = useVoice();

  return (
    <InRoom>
      <Show when={voice.focusTrack()}>
        <TrackLoop tracks={() => [voice.focusTrack()!]}>
          {() => (
            <section class={stage}>
              <ParticipantTile phone="stage" />
            </section>
          )}
        </TrackLoop>
      </Show>
      <div class={grid}>
        <TrackLoop
          tracks={() => voice.vidTracks().filter((t) => !voice.isFocus(t))}
        >
          {() => <ParticipantTile phone="tile" />}
        </TrackLoop>
      </div>
    </InRoom>
  );
}

/**
 * Screen sharing only where the browser can do it (most phones cannot)
 */
const canShareScreen =
  typeof navigator !== "undefined" &&
  typeof navigator.mediaDevices?.getDisplayMedia === "function";

function PhoneCallToolbar() {
  const voice = useVoice();
  const { t } = useLingui();
  const { limits } = useInstance();

  return (
    <div
      role="toolbar"
      aria-label={t`Call controls`}
      class={toolbar}
      style={{
        "grid-template-columns": `repeat(${canShareScreen ? 5 : 4}, minmax(0, 1fr))`,
      }}
    >
      <button
        type="button"
        class={toolButton({ muted: !voice.microphone() })}
        aria-pressed={!voice.microphone()}
        disabled={!voice.speakingPermission}
        onClick={() => voice.toggleMute()}
      >
        <Symbol size={22}>{voice.microphone() ? "mic" : "mic_off"}</Symbol>
        {t`Microphone`}
      </button>
      <button
        type="button"
        class={toolButton({
          muted: voice.deafen() || !voice.listenPermission,
        })}
        aria-pressed={voice.deafen()}
        disabled={!voice.listenPermission}
        onClick={() => voice.toggleDeafen()}
      >
        <Symbol size={22}>
          {voice.deafen() || !voice.listenPermission
            ? "volume_off"
            : "volume_up"}
        </Symbol>
        {t`Speaker`}
      </button>
      <button
        type="button"
        class={toolButton({ active: limits().video && voice.video() })}
        aria-pressed={voice.video()}
        disabled={!limits().video}
        onClick={() => voice.toggleCamera()}
      >
        <Symbol size={22}>{voice.video() ? "videocam" : "videocam_off"}</Symbol>
        {t`Camera`}
      </button>
      <Show when={canShareScreen}>
        <button
          type="button"
          class={toolButton({ active: limits().video && voice.screenshare() })}
          aria-pressed={voice.screenshare()}
          disabled={!limits().video}
          onClick={() => voice.toggleScreenshare()}
        >
          <Symbol size={22}>
            {voice.screenshare() ? "stop_screen_share" : "screen_share"}
          </Symbol>
          {t`Screen`}
        </button>
      </Show>
      <button
        type="button"
        class={toolButton({ leave: true })}
        onClick={() => voice.disconnect()}
      >
        <Symbol size={22}>call_end</Symbol>
        {t`Leave call`}
      </button>
    </div>
  );
}

/**
 * Collapsed call over the channel chat: name, status, mic, back to the call
 * and leave
 */
function PhoneCallBar() {
  const voice = useVoice();
  const { t } = useLingui();
  const status = useStatusText();

  return (
    <div class={bar}>
      <div class={titleColumn}>
        <span class={barTitle}>{voice.channel()?.displayName}</span>
        <span class={statusText({ state: voice.state() as never })}>
          {status()}
        </span>
      </div>
      <button
        type="button"
        class={headerButton({ muted: !voice.microphone() })}
        aria-label={voice.microphone() ? t`Mute` : t`Unmute`}
        disabled={!voice.speakingPermission}
        onClick={() => voice.toggleMute()}
      >
        <Symbol size={20}>{voice.microphone() ? "mic" : "mic_off"}</Symbol>
      </button>
      <button
        type="button"
        class={headerButton({ strong: true })}
        aria-label={t`Open call`}
        onClick={() => voice.toggleLayout("collapsed")}
      >
        <Symbol size={20}>expand_less</Symbol>
      </button>
      <button
        type="button"
        class={headerButton({ leave: true })}
        aria-label={t`End call`}
        onClick={() => voice.disconnect()}
      >
        <Symbol size={20}>call_end</Symbol>
      </button>
    </div>
  );
}

const screen = css({
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  background: "var(--md-sys-color-surface-container-lowest)",
  color: "var(--md-sys-color-on-surface)",
  fontSize: "15px",
});

/**
 * MobileCall mockup header: 56px, 0 6px, 4px apart
 */
const header = css({
  height: "56px",
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "4px",
  padding: "0 6px",
});

const headerButton = cva({
  base: {
    flexShrink: 0,
    width: "44px",
    height: "44px",
    display: "grid",
    placeItems: "center",
    border: 0,
    borderRadius: "10px",
    cursor: "pointer",
    color: "var(--md-sys-color-on-surface-variant)",
    background: "transparent",
    "&:disabled": { opacity: 0.5, cursor: "not-allowed" },
  },
  variants: {
    strong: {
      true: { color: "var(--md-sys-color-on-surface)" },
    },
    muted: {
      true: {
        color: "var(--md-sys-color-on-error-container)",
        background: "var(--md-sys-color-error-container)",
      },
    },
    leave: {
      true: { color: "#fff", background: "#e5484d" },
    },
  },
});

const titleColumn = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
});

const title = css({
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  fontSize: "16px",
  fontWeight: 600,
});

const statusText = cva({
  base: {
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    fontSize: "12px",
    fontWeight: 400,
    color: "var(--md-sys-color-outline)",
  },
  variants: {
    state: {
      READY: {},
      CONNECTING: {},
      RECONNECTING: {},
      CONNECTED: { color: "var(--brand-presence-online)" },
      DISCONNECTED: { color: "var(--md-sys-color-error)" },
    },
  },
});

/**
 * MobileCall mockup stream: full width, 220px
 */
const stage = css({
  position: "relative",
  flexShrink: 0,
  height: "220px",
  display: "flex",
});

/**
 * MobileCall mockup tiles: 16px padding, two columns 10px apart
 */
const grid = css({
  flexGrow: 1,
  minHeight: 0,
  overflowY: "auto",
  padding: "16px",
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "10px",
  alignContent: "start",
});

/**
 * MobileCall mockup control bar: 14px 16px 24px, 10px apart, #17181c,
 * rounded 20px on top
 */
const toolbar = css({
  flexShrink: 0,
  display: "grid",
  gap: "10px",
  padding: "14px 16px 24px",
  background: "var(--md-sys-color-surface-container-high)",
  borderRadius: "20px 20px 0 0",
});

/**
 * MobileCall mockup button: 64px, radius 16, #23252b, 22px icon over an
 * 11px label 4px below
 */
const toolButton = cva({
  base: {
    minWidth: 0,
    height: "64px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    border: 0,
    borderRadius: "16px",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: "11px",
    fontWeight: 400,
    lineHeight: "normal",
    whiteSpace: "nowrap",
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
    "&:disabled": { opacity: 0.5, cursor: "not-allowed" },
  },
  variants: {
    muted: {
      true: {
        background: "var(--md-sys-color-error-container)",
        color: "var(--md-sys-color-on-error-container)",
      },
    },
    active: {
      true: {
        background: "var(--md-sys-color-on-surface)",
        color: "var(--md-sys-color-surface-container-high)",
      },
    },
    leave: {
      true: {
        fontWeight: 600,
        color: "#fff",
        background: "#e5484d",
      },
    },
  },
});

/**
 * Collapsed bar: 56px, same paddings as the header, a hairline under it
 */
const bar = css({
  width: "100%",
  height: "56px",
  display: "flex",
  alignItems: "center",
  gap: "4px",
  padding: "0 6px 0 14px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-high)",
  borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
});

const barTitle = css({
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  fontSize: "14px",
  fontWeight: 600,
});
