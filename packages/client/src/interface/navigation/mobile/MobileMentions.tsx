import { For, Match, Show, Switch, createMemo } from "solid-js";

import { Plural, Trans } from "@lingui/solid/macro";
import { Channel } from "@stoat/lib";
import { css } from "styled-system/css";

import { ChannelContextMenu } from "@revolt/app";
import { useClient } from "@revolt/client";
import { TextWithEmoji } from "@revolt/markdown";
import { useState } from "@revolt/state";
import { Avatar } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";

import {
  countBadge,
  row,
  rowLine,
  rowName,
  rowText,
  rowTop,
} from "./MobileHome";
import {
  emptyLine,
  mobileHeader,
  mobileTitle,
  screen,
  sheetList,
} from "./styles";

/**
 * zz: "Mentions" tab of the phone layout: every channel where someone
 * mentioned you and you have not read it yet, newest first
 */
export function MobileMentions() {
  const state = useState();
  const client = useClient();

  const channels = createMemo(() =>
    client()
      .channels.toList()
      .filter(
        (channel) =>
          channel.mentions?.size &&
          !state.notifications.isChannelMuted(channel),
      )
      .sort(
        (a, b) =>
          +(b.lastMessageAt ?? b.updatedAt) - +(a.lastMessageAt ?? a.updatedAt),
      ),
  );

  return (
    <div class={screen}>
      <header class={mobileHeader}>
        <h1 class={mobileTitle}>
          <Trans>Mentions</Trans>
        </h1>
      </header>

      <div use:invisibleScrollable={{ class: sheetList }}>
        <For
          each={channels()}
          fallback={
            <span class={emptyLine}>
              <Trans>No new mentions</Trans>
            </span>
          }
        >
          {(channel) => (
            <MentionRow
              channel={channel}
              onOpen={() => state.appDrawer()?.setShown(true)}
            />
          )}
        </For>
      </div>
    </div>
  );
}

/**
 * Channel with unread mentions: where, the latest mention if it is loaded,
 * and how many there are
 */
function MentionRow(props: { channel: Channel; onOpen: () => void }) {
  const client = useClient();

  /** newest mentioning message we have in the cache */
  const latest = () => {
    let found;
    for (const id of props.channel.mentions ?? []) {
      const message = client().messages.get(id);
      if (message && (!found || +message.createdAt > +found.createdAt))
        found = message;
    }
    return found;
  };

  const title = () =>
    props.channel.type === "TextChannel"
      ? `#${props.channel.name}`
      : (props.channel.displayName ?? "");

  return (
    <a
      href={props.channel.path}
      class={row}
      data-unread
      onClick={() => props.onOpen()}
      use:floating={{
        contextMenu: () => <ChannelContextMenu channel={props.channel} />,
      }}
    >
      <Switch
        fallback={
          <span class={tile}>
            <Avatar
              size={44}
              shape="rounded-square"
              src={props.channel.server?.iconURL ?? props.channel.iconURL}
              fallback={props.channel.server?.name ?? props.channel.name}
            />
          </span>
        }
      >
        <Match when={props.channel.type === "DirectMessage"}>
          <PresenceAvatar
            size={44}
            src={props.channel.iconURL}
            fallback={props.channel.recipient?.displayName}
          />
        </Match>
      </Switch>
      <span class={rowText}>
        <span class={rowTop}>
          <span class={rowName}>
            <TextWithEmoji content={title()} />
          </span>
        </span>
        <span class={rowLine}>
          <Show
            when={latest()}
            fallback={
              <>
                <Show when={props.channel.server}>
                  {props.channel.server!.name}
                  {" · "}
                </Show>
                <Plural
                  value={props.channel.mentions!.size}
                  one="# mention"
                  other="# mentions"
                />
              </>
            }
          >
            {(message) => (
              <TextWithEmoji
                content={`${message().author?.displayName ?? ""}: ${message().content ?? ""}`}
              />
            )}
          </Show>
        </span>
      </span>
      <span class={countBadge}>{props.channel.mentions!.size}</span>
    </a>
  );
}

const tile = css({
  display: "flex",
  flexShrink: 0,
  // 12px corners on the 44px tile (svg units: 44/32)
  "& foreignObject > div": { borderRadius: "8.73px" },
  "--avatar-fallback-bg": "var(--md-sys-color-surface-container-highest)",
  "--avatar-fallback-weight": "700",
});
