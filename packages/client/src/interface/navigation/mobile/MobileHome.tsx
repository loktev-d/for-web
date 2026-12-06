import { For, Match, Show, Switch, createMemo } from "solid-js";

import { Plural, Trans, useLingui } from "@lingui/solid/macro";
import { Channel, User } from "@stoat/lib";
import { css } from "styled-system/css";

import { ChannelContextMenu, UserContextMenu } from "@revolt/app";
import { useClient } from "@revolt/client";
import { useTime } from "@revolt/i18n";
import { TextWithEmoji } from "@revolt/markdown";
import { useModals } from "@revolt/modal";
import { useNavigate, useSmartParams } from "@revolt/routing";
import { useState } from "@revolt/state";
import { Avatar } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";

import { ICON, LineIcon } from "./icons";
import {
  headerButton,
  mobileHeader,
  mobileTitle,
  screen,
  sheetList,
} from "./styles";

/**
 * zz: "Messages" tab of the phone layout (MobileHome mockup): friend
 * requests on top, then the conversations
 *
 * The "now playing" strip of the mockup is left out: the server does not
 * report what people play.
 */
export function MobileHome() {
  const { t } = useLingui();
  const state = useState();
  const client = useClient();
  const params = useSmartParams();
  const navigate = useNavigate();
  const { openModal } = useModals();

  const conversations = createMemo(() =>
    state.ordering.orderedConversations(client()),
  );

  const incoming = createMemo(() =>
    client().users.filter((user) => user.relationship === "Incoming"),
  );

  /** show the content pane after a row is tapped */
  const reveal = () => state.appDrawer()?.setShown(true);

  return (
    <div class={screen}>
      <header class={mobileHeader}>
        <h1 class={mobileTitle}>
          <Trans>Messages</Trans>
        </h1>
        <button
          type="button"
          class={headerButton}
          aria-label={t`Friends`}
          onClick={() => {
            navigate("/friends");
            reveal();
          }}
        >
          <LineIcon>
            <circle cx="9" cy="8" r="4" />
            <path d={ICON.friends} />
          </LineIcon>
        </button>
        <button
          type="button"
          class={headerButton}
          aria-label={t`Add friend`}
          onClick={() => openModal({ type: "add_friend", client: client() })}
        >
          <LineIcon>
            <circle cx="9" cy="8" r="4" />
            <path d={ICON.addFriend} />
          </LineIcon>
        </button>
      </header>

      <div use:invisibleScrollable={{ class: sheetList }}>
        <For each={incoming()}>{(user) => <RequestRow user={user} />}</For>
        <For each={conversations()}>
          {(channel) => (
            <ConversationRow
              channel={channel}
              active={channel.id === params().channelId}
              onOpen={reveal}
            />
          )}
        </For>
        <button
          type="button"
          class={newGroup}
          onClick={() => openModal({ type: "create_group", client: client() })}
        >
          <Trans>Create a new group</Trans>
        </button>
      </div>
    </div>
  );
}

/**
 * Incoming friend request with an accept button
 */
function RequestRow(props: { user: User }) {
  const { openModal } = useModals();

  return (
    <div
      class={`${row} ${requestRow}`}
      role="button"
      tabindex="0"
      onClick={() => openModal({ type: "user_profile", user: props.user })}
      use:floating={{
        contextMenu: () => <UserContextMenu user={props.user} />,
      }}
    >
      <PresenceAvatar
        size={44}
        src={props.user.animatedAvatarURL}
        fallback={props.user.displayName}
      />
      <span class={rowText}>
        <span class={rowName}>{props.user.displayName}</span>
        <span class={rowLine}>
          <Trans>wants to be friends</Trans>
        </span>
      </span>
      <button
        type="button"
        class={acceptButton}
        onClick={(e) => {
          e.stopPropagation();
          props.user.addFriend();
        }}
      >
        <Trans>Accept</Trans>
      </button>
    </div>
  );
}

/**
 * A conversation: avatar, name, time and the last message
 */
function ConversationRow(props: {
  channel: Channel;
  active: boolean;
  onOpen: () => void;
}) {
  const { t } = useLingui();
  const dayjs = useTime();

  const recipient = () => props.channel.recipient;
  const mentions = () => props.channel.mentions?.size ?? 0;
  const unread = () => !props.active && props.channel.unread;

  /** "19:14", "yesterday" or "8 нояб." */
  const time = () => {
    const at = props.channel.lastMessageAt;
    if (!at) return;
    const date = dayjs(at);
    const now = dayjs();
    if (date.isSame(now, "day")) return date.format("HH:mm");
    if (date.isSame(now.subtract(1, "day"), "day")) return t`yesterday`;
    return date.format(date.isSame(now, "year") ? "D MMM" : "D MMM YYYY");
  };

  /** last message, "Name: text" in groups */
  const line = () => {
    const message = props.channel.lastMessage;
    if (!message) return;
    const text =
      message.content ||
      (message.attachments?.length ? t`Attachment` : undefined);
    if (!text) return;
    return props.channel.type === "Group" && message.author
      ? `${message.author.displayName}: ${text}`
      : text;
  };

  return (
    <a
      href={`/channel/${props.channel.id}`}
      class={row}
      aria-current={props.active ? "page" : undefined}
      data-unread={unread()}
      data-muted={props.channel.muted}
      onClick={() => props.onOpen()}
      use:floating={{
        contextMenu: () =>
          props.channel.type === "DirectMessage" ? (
            <UserContextMenu user={recipient()!} channel={props.channel} />
          ) : (
            <ChannelContextMenu channel={props.channel} />
          ),
      }}
    >
      {/* MobileHome mockup: 44px, groups 12px corners, dot 12 + 3 at -2 */}
      <Switch>
        <Match when={props.channel.type === "Group"}>
          <span class={groupIcon}>
            <Avatar
              size={44}
              shape="rounded-square"
              fallback={props.channel.name}
              src={props.channel.iconURL}
            />
          </span>
        </Match>
        <Match when={props.channel.type === "DirectMessage"}>
          <PresenceAvatar
            size={44}
            src={props.channel.iconURL}
            fallback={recipient()?.displayName}
            presence={recipient()?.online ? recipient()?.presence : undefined}
            dot={12}
            dotBorder={3}
            dotOffset={-2}
          />
        </Match>
      </Switch>
      <span class={rowText}>
        <span class={rowTop}>
          <span class={rowName}>
            <Switch>
              <Match when={props.channel.type === "Group"}>
                <TextWithEmoji content={props.channel.name!} />
              </Match>
              <Match when={props.channel.type === "DirectMessage"}>
                {recipient()?.displayName}
              </Match>
            </Switch>
          </span>
          <Show when={time()}>
            <span class={rowTime}>{time()}</span>
          </Show>
        </span>
        <span class={rowLine}>
          <Switch
            fallback={
              <Show when={props.channel.type === "Group"}>
                <Plural
                  value={props.channel.recipientIds.size}
                  one="# member"
                  other="# members"
                />
              </Show>
            }
          >
            <Match when={line()}>
              <TextWithEmoji content={line()!} />
            </Match>
          </Switch>
        </span>
      </span>
      <Show when={unread() && mentions()}>
        <span class={countBadge}>{mentions()}</span>
      </Show>
    </a>
  );
}

const newGroup = css({
  flexShrink: 0,
  alignSelf: "center",
  marginTop: "8px",
  height: "36px",
  paddingInline: "12px",
  border: 0,
  borderRadius: "10px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
});

/** a list row of the Messages / Mentions tabs */
export const row = css({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "10px",
  borderRadius: "12px",
  cursor: "pointer",
  textDecoration: "none",
  color: "var(--md-sys-color-on-surface)",
  "--avatar-ring": "var(--md-sys-color-surface-container-high)",
  WebkitTapHighlightColor: "transparent",
  "&:active, &[aria-current=page]": {
    background: "var(--md-sys-color-surface-container)",
    "--avatar-ring": "var(--md-sys-color-surface-container)",
  },
  "&[data-muted=true]": { opacity: 0.6 },
});

const requestRow = css({
  background: "var(--md-sys-color-surface-container)",
  "--avatar-ring": "var(--md-sys-color-surface-container)",
});

const groupIcon = css({
  display: "flex",
  flexShrink: 0,
  // 12px corners on the 44px tile (svg units: 44/32)
  "& foreignObject > div": { borderRadius: "8.73px" },
  "--avatar-fallback-bg": "#3a3d44",
});

export const rowText = css({
  display: "flex",
  flexDirection: "column",
  flexGrow: 1,
  minWidth: 0,
});

export const rowTop = css({
  display: "flex",
  justifyContent: "space-between",
  alignItems: "baseline",
  gap: "8px",
});

export const rowName = css({
  fontWeight: 600,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

export const rowTime = css({
  flexShrink: 0,
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
});

export const rowLine = css({
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  "&:empty": { display: "none" },
  "[data-unread=true] &": { color: "var(--md-sys-color-on-surface)" },
});

export const countBadge = css({
  flexShrink: 0,
  minWidth: "20px",
  height: "20px",
  padding: "0 6px",
  boxSizing: "border-box",
  borderRadius: "10px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "12px",
  fontWeight: 700,
  color: "#fff",
  background: "var(--md-sys-color-error)",
});

const acceptButton = css({
  flexShrink: 0,
  height: "34px",
  padding: "0 12px",
  border: 0,
  borderRadius: "10px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-primary)",
  background: "var(--md-sys-color-primary)",
});
