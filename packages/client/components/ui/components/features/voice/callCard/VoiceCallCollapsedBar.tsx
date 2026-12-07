import { Show } from "solid-js";
import {
  TrackLoop,
  useEnsureParticipant,
  useIsSpeaking,
  useTracks,
} from "solid-livekit-components";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Track } from "livekit-client";
import { css, cva } from "styled-system/css";

import { useUser } from "@revolt/markdown/users";
import { useVoice } from "@revolt/rtc";
import { Avatar } from "@revolt/ui/components/design";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { CallSpinner } from "./CallSpinner";

/**
 * zz: CallCollapsed mockup: the call folded into a 56px bar over the chat,
 * avatars with a ring on whoever talks, the main controls and Expand
 */
export function VoiceCallCollapsedBar() {
  const voice = useVoice();
  const { t } = useLingui();

  const tracks = useTracks(
    [{ source: Track.Source.Microphone, withPlaceholder: true }],
    { onlySubscribed: false },
  );
  const count = () => tracks().length;

  return (
    <section class={bar}>
      <div class={people}>
        <TrackLoop tracks={tracks}>{() => <Person />}</TrackLoop>
      </div>
      <span class={summary}>
        <Show
          when={voice.state() === "CONNECTED"}
          fallback={
            <>
              <CallSpinner />
              <Show
                when={voice.state() === "RECONNECTING"}
                fallback={<Trans>Connecting…</Trans>}
              >
                <Trans>Reconnecting…</Trans>
              </Show>
            </>
          }
        >
          <Trans>{count()} in the call</Trans>
        </Show>
      </span>

      <div class={controls}>
        <button
          type="button"
          class={control({ muted: !voice.microphone() })}
          aria-label={voice.microphone() ? t`Mute` : t`Unmute`}
          disabled={!voice.speakingPermission}
          onClick={() => voice.toggleMute()}
        >
          <Symbol size={20}>{voice.microphone() ? "mic" : "mic_off"}</Symbol>
        </button>
        <button
          type="button"
          class={control({ muted: voice.deafen() })}
          aria-label={voice.deafen() ? t`Undeafen` : t`Deafen`}
          disabled={!voice.listenPermission}
          onClick={() => voice.toggleDeafen()}
        >
          <Symbol size={20}>
            {voice.deafen() ? "headset_off" : "headset"}
          </Symbol>
        </button>
        <button
          type="button"
          class={control({ active: voice.screenshare() })}
          aria-label={voice.screenshare() ? t`Stop sharing` : t`Share screen`}
          onClick={() => voice.toggleScreenshare()}
        >
          <Symbol size={20}>screen_share</Symbol>
        </button>
        <button
          type="button"
          class={control({ leave: true })}
          aria-label={t`Disconnect`}
          onClick={() => voice.disconnect()}
        >
          <Symbol size={20}>call_end</Symbol>
        </button>
        <span class={divider} />
        <button
          type="button"
          class={control({ plain: true })}
          aria-label={t`Expand call`}
          onClick={() => voice.toggleLayout("collapsed")}
        >
          <Symbol size={20}>keyboard_arrow_down</Symbol>
        </button>
      </div>
    </section>
  );
}

function Person() {
  const participant = useEnsureParticipant();
  const speaking = useIsSpeaking(participant);
  const user = useUser(participant.identity);

  return (
    <span class={person({ speaking: speaking() })} title={user().username}>
      <Avatar size={28} src={user().avatar} fallback={user().username} />
    </span>
  );
}

const bar = css({
  height: "100%",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  gap: "14px",
  padding: "0 10px 0 14px",
  color: "var(--md-sys-color-on-surface)",
});

const people = css({ display: "flex", gap: "8px", flexShrink: 0 });

const person = cva({
  base: {
    display: "flex",
    borderRadius: "50%",
    transition: "box-shadow var(--transitions-fast)",
  },
  variants: {
    speaking: {
      true: { boxShadow: "0 0 0 2px #0e0f12, 0 0 0 4px #46c46e" },
    },
  },
});

const summary = css({
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  gap: "8px",
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const controls = css({
  marginLeft: "auto",
  display: "flex",
  alignItems: "center",
  gap: "6px",
});

const control = cva({
  base: {
    width: "36px",
    height: "36px",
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
    muted: { true: { color: "#f05252", background: "#2a1b1d" } },
    active: {
      true: {
        color: "var(--md-sys-color-on-primary)",
        background: "var(--md-sys-color-primary)",
      },
    },
    leave: { true: { color: "#fff", background: "#e5484d" } },
    plain: {
      true: {
        color: "var(--md-sys-color-on-surface-variant)",
        background: "transparent",
        "&:hover": { background: "#23252b" },
      },
    },
  },
});

const divider = css({
  width: "1px",
  height: "22px",
  margin: "0 4px",
  background: "#2a2d33",
});
