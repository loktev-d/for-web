import { For, Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Channel } from "@stoat/lib";
import { css } from "styled-system/css";

import { useUsers } from "@revolt/markdown/users";
import { useVoice } from "@revolt/rtc";
import { Avatar } from "@revolt/ui/components/design";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

/**
 * Call card (preview)
 *
 * zz: CallIdle mockup: a 64px strip over the chat with who is inside, who
 * shows their screen, and a Join button
 */
export function VoiceCallCardPreview(props: { channel: Channel }) {
  const voice = useVoice();
  const { t } = useLingui();

  const ids = () => [...props.channel.voiceParticipants.keys()];
  const users = useUsers(ids);

  const names = () =>
    users()
      .map((user) => user?.username)
      .filter((x): x is string => !!x);

  const streamer = () => {
    for (const participant of props.channel.voiceParticipants.values()) {
      if (participant.isScreensharing()) {
        const index = ids().indexOf(participant.userId);
        return names()[index] ?? users()[index]?.username;
      }
    }
  };

  const title = () => {
    const list = names();
    if (!list.length) return t`Nobody here yet`;
    if (list.length > 3) {
      const shown = list.slice(0, 3).join(", ");
      const more = list.length - 3;
      return t`In the channel: ${shown} and ${more} more`;
    }
    const shown = list.join(", ");
    return t`In the channel: ${shown}`;
  };

  return (
    <section class={strip}>
      <div class={avatars}>
        <For
          each={users().slice(0, 4)}
          fallback={
            <span class={emptyIcon}>
              <Symbol size={18}>graphic_eq</Symbol>
            </span>
          }
        >
          {(user) => (
            <span class={avatarRing}>
              <Avatar size={30} src={user?.avatar} fallback={user?.username} />
            </span>
          )}
        </For>
      </div>
      <div class={text}>
        <span class={titleText}>{title()}</span>
        <span class={subText}>
          <Show
            when={streamer()}
            fallback={
              names().length ? (
                <Trans>Voice channel</Trans>
              ) : (
                <Trans>Join and the others will see you here</Trans>
              )
            }
          >
            <span class={live}>LIVE</span>
            <Trans>{streamer()} is sharing their screen</Trans>
          </Show>
        </span>
      </div>
      <button
        type="button"
        class={join}
        onClick={() => voice.connect(props.channel)}
      >
        <Symbol size={18}>mic</Symbol>
        <Show
          when={voice.state() === "READY"}
          fallback={<Trans>Switch here</Trans>}
        >
          <Trans>Join call</Trans>
        </Show>
      </button>
    </section>
  );
}

const strip = css({
  height: "100%",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  gap: "14px",
  padding: "0 16px",
  color: "var(--md-sys-color-on-surface)",
});

const avatars = css({
  display: "flex",
  flexShrink: 0,
  "& > span:not(:first-child)": { marginInlineStart: "-8px" },
});

const avatarRing = css({
  display: "flex",
  borderRadius: "50%",
  boxShadow: "0 0 0 2px #121316",
});

const emptyIcon = css({
  width: "34px",
  height: "34px",
  display: "grid",
  placeItems: "center",
  borderRadius: "50%",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "#23252b",
});

const text = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "3px",
  "& > span": {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});

const titleText = css({ fontSize: "14px", fontWeight: 600 });

const subText = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const live = css({
  flexShrink: 0,
  padding: "2px 6px",
  borderRadius: "4px",
  fontSize: "10px",
  fontWeight: 700,
  letterSpacing: "0.04em",
  color: "#fff",
  background: "#e5484d",
});

const join = css({
  flexShrink: 0,
  height: "38px",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  padding: "0 16px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "14px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-primary)",
  background: "var(--md-sys-color-primary)",
  "&:hover": { filter: "brightness(1.08)" },
});
