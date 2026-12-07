import { Show } from "solid-js";
import {
  TrackLoop,
  TrackReference,
  useTrackRefContext,
  VideoTrack,
} from "solid-livekit-components";

import { useLingui } from "@lingui/solid/macro";
import { useNavigate } from "@solidjs/router";
import { Track } from "livekit-client";
import { css, cva } from "styled-system/css";

import { useUser } from "@revolt/markdown/users";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { Avatar } from "@revolt/ui/components/design";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

/**
 * zz: CallPip mockup: while you are elsewhere and someone in the call shows
 * a screen or camera, a 352px mini-player floats over the page (drag it to
 * any corner). It shows the video, who it is and where, and lets you go back
 * to the call, mute, hang up or close the player
 */
export function VoiceCallCardPiP(props: { onClose: () => void }) {
  const voice = useVoice();
  const state = useState();
  const navigate = useNavigate();
  const { t } = useLingui();

  /** focused video, else a screen share, else a camera */
  const track = () => {
    const focus = voice.focusTrack();
    if (focus?.publication) return focus;
    const tracks = voice
      .vidTracks()
      .filter((t) => t.publication && !t.publication.isMuted);
    return (
      tracks.find((t) => t.source === Track.Source.ScreenShare) ?? tracks[0]
    );
  };

  const user = useUser(() => track()?.participant.identity ?? "");

  function back() {
    navigate(voice.channel()?.path ?? "");
    state.appDrawer()?.setShown(true);
  }

  return (
    <section class={card}>
      <div class={video}>
        <Show when={track()}>
          <TrackLoop tracks={() => [track()!]}>{() => <MiniVideo />}</TrackLoop>
        </Show>
        <Show when={track()?.source === Track.Source.ScreenShare}>
          <span class={live}>LIVE</span>
        </Show>
        <div class={corner}>
          <button
            type="button"
            class={button({ overlay: true })}
            aria-label={t`Return to voice channel`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={back}
          >
            <Symbol size={18}>open_in_full</Symbol>
          </button>
          <button
            type="button"
            class={button({ overlay: true })}
            aria-label={t`Close mini player`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => props.onClose()}
          >
            <Symbol size={18}>close</Symbol>
          </button>
        </div>
      </div>
      <div class={footer}>
        <Avatar size={24} src={user().avatar} fallback={user().username} />
        <div class={who}>
          <span class={name}>{user().username}</span>
          <span class={where}>
            {voice.channel()?.name ?? voice.channel()?.recipient?.username}
            <Show when={voice.channel()?.server}>
              {" · "}
              {voice.channel()!.server!.name}
            </Show>
          </span>
        </div>
        <div class={actions}>
          <button
            type="button"
            class={button({ muted: !voice.microphone() })}
            aria-label={voice.microphone() ? t`Mute` : t`Unmute`}
            disabled={!voice.speakingPermission}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => voice.toggleMute()}
          >
            <Symbol size={18}>{voice.microphone() ? "mic" : "mic_off"}</Symbol>
          </button>
          <button
            type="button"
            class={button({ leave: true })}
            aria-label={t`Disconnect`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => voice.disconnect()}
          >
            <Symbol size={18}>call_end</Symbol>
          </button>
        </div>
      </div>
    </section>
  );
}

function MiniVideo() {
  const track = useTrackRefContext();

  return (
    <VideoTrack
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        "object-fit": "contain",
      }}
      trackRef={track as TrackReference}
      manageSubscription={true}
    />
  );
}

const card = css({
  pointerEvents: "all",
  userSelect: "none",
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  borderRadius: "12px",
  color: "var(--md-sys-color-on-surface)",
  background: "#121316",
  boxShadow: "0 16px 48px rgba(0,0,0,0.55), 0 0 0 1px #2a2d33",
});

const video = css({
  position: "relative",
  flexGrow: 1,
  minHeight: 0,
  background: "#000",
});

const live = css({
  position: "absolute",
  left: "10px",
  top: "10px",
  padding: "2px 6px",
  borderRadius: "4px",
  fontSize: "10px",
  fontWeight: 700,
  letterSpacing: "0.04em",
  color: "#fff",
  background: "#e5484d",
});

const corner = css({
  position: "absolute",
  right: "8px",
  top: "8px",
  display: "flex",
  gap: "4px",
});

const footer = css({
  height: "48px",
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "0 8px 0 12px",
});

const who = css({
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  "& > span": {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});

const name = css({ fontSize: "13px", fontWeight: 600 });

const where = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const actions = css({ marginLeft: "auto", display: "flex", gap: "4px" });

const button = cva({
  base: {
    width: "32px",
    height: "32px",
    flexShrink: 0,
    display: "grid",
    placeItems: "center",
    border: 0,
    borderRadius: "8px",
    cursor: "pointer",
    color: "var(--md-sys-color-on-surface)",
    background: "#23252b",
    "&:disabled": { opacity: 0.5, cursor: "default" },
  },
  variants: {
    overlay: { true: { background: "rgba(11,12,14,0.72)" } },
    muted: { true: { color: "#f05252", background: "#2a1b1d" } },
    leave: { true: { color: "#fff", background: "#e5484d" } },
  },
});
