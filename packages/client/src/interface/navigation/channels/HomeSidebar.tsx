import {
  For,
  JSX,
  Match,
  Show,
  Switch,
  createMemo,
  splitProps,
} from "solid-js";

import { Plural, Trans, useLingui } from "@lingui/solid/macro";
import { Channel } from "@stoat/lib";
import { css } from "styled-system/css";

import { ChannelContextMenu, UserContextMenu } from "@revolt/app";
import { useClient } from "@revolt/client";
import { useDevice } from "@revolt/common";
import Instance from "@revolt/instance/Instance";
import { TextWithEmoji } from "@revolt/markdown";
import { useModals } from "@revolt/modal";
import { useLocation, useNavigate } from "@revolt/routing";
import { Avatar } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";
import {
  ActivityLine,
  userActivity,
} from "@revolt/ui/components/features/profiles/Activity";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { SidebarPanel } from "./SidebarPanel";
import { SidebarBase } from "./common";

interface Props {
  /**
   * Ordered list of conversations
   */
  conversations: () => Channel[];

  /**
   * Current channel ID
   */
  channelId?: string;

  /**
   * Open the saved notes channel
   */
  openSavedNotes: (
    navigate?: ReturnType<typeof useNavigate>,
  ) => string | undefined;
}

/**
 * Display home navigation and conversations
 */
export const HomeSidebar = (props: Props) => {
  const { t } = useLingui();
  const client = useClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { openModal } = useModals();
  const { isMobile } = useDevice();

  const savedNotesChannelId = createMemo(() => props.openSavedNotes());

  const pendingRequests = createMemo(() => {
    return client().users.filter((user) => user.relationship === "Incoming")
      .length;
  });

  const NavRow = (p: {
    href?: string;
    onClick?: () => void;
    selected: boolean;
    icon: string;
    children: JSX.Element;
  }) => (
    <a
      class={navRow}
      href={p.href}
      aria-current={p.selected ? "page" : undefined}
      onClick={() => p.onClick?.()}
    >
      <Symbol size={20}>{p.icon}</Symbol>
      {p.children}
    </a>
  );

  return (
    <SidebarBase class="channel_bar home">
      {/* zz: Home mockup: search, friends, notes, then the conversations */}
      <div use:invisibleScrollable={{ class: list }}>
        <button
          type="button"
          class={searchButton}
          onClick={() => openModal({ type: "quick_switch" })}
        >
          <Trans>Find or start a conversation</Trans>
        </button>

        <NavRow
          href="/app"
          icon="home"
          selected={Instance.relPath(location.pathname) === "/app"}
        >
          <Trans>Home</Trans>
        </NavRow>

        <NavRow
          href="/friends"
          icon="group"
          selected={Instance.relPath(location.pathname) === "/friends"}
        >
          <Trans>Friends</Trans>
          <Show when={pendingRequests()}>
            <span class={badge}>{pendingRequests()}</span>
          </Show>
        </NavRow>

        <NavRow
          href={
            savedNotesChannelId()
              ? `/channel/${savedNotesChannelId()}`
              : undefined
          }
          onClick={
            savedNotesChannelId()
              ? undefined
              : () => props.openSavedNotes(navigate)
          }
          icon="note_stack"
          selected={
            !!props.channelId && savedNotesChannelId() === props.channelId
          }
        >
          <Trans>Saved Notes</Trans>
        </NavRow>

        <div class={category}>
          <Trans>Direct Messages</Trans>
          <button
            type="button"
            class={addButton}
            aria-label={t`Create a new group`}
            onClick={() =>
              openModal({
                type: "create_group",
                client: client(),
              })
            }
            use:floating={{
              tooltip: {
                placement: "right",
                content: t`Create a new group`,
              },
            }}
          >
            <Symbol size={18}>add</Symbol>
          </button>
        </div>

        <For each={props.conversations()}>
          {(channel) => (
            <Entry
              channel={channel}
              active={channel.id === props.channelId}
              isMobile={isMobile}
            />
          )}
        </For>
      </div>
      <SidebarPanel />
    </SidebarBase>
  );
};

const list = css({
  flexGrow: 1,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  padding: "10px 8px",
});

const searchButton = css({
  flexShrink: 0,
  height: "36px",
  marginBottom: "8px",
  paddingInline: "10px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: "13px",
  color: "var(--md-sys-color-outline)",
  background: "var(--md-sys-color-surface-container-lowest)",
});

const navRow = css({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "10px",
  height: "40px",
  paddingInline: "10px",
  borderRadius: "8px",
  cursor: "pointer",
  textDecoration: "none",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface-variant)",
  "&:hover": { background: "var(--md-sys-color-surface-container)" },
  "&[aria-current=page]": {
    fontWeight: 600,
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
});

const badge = css({
  marginLeft: "auto",
  flexShrink: 0,
  minWidth: "18px",
  height: "18px",
  paddingInline: "5px",
  borderRadius: "9px",
  display: "grid",
  placeItems: "center",
  fontSize: "11px",
  fontWeight: 700,
  color: "white",
  background: "var(--md-sys-color-error)",
});

const category = css({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "16px 10px 6px",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-outline)",
});

const addButton = css({
  width: "22px",
  height: "22px",
  display: "grid",
  placeItems: "center",
  padding: 0,
  border: 0,
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": { color: "var(--md-sys-color-on-surface)" },
});

/**
 * Single conversation entry
 */
function Entry(
  props: { channel: Channel; active: boolean; isMobile: boolean } /*& Omit<
    ComponentProps<typeof Link>,
    "href"
  >*/,
) {
  const [local, remote] = splitProps(props, ["channel", "active", "isMobile"]);

  const { t } = useLingui();

  /**
   * Determine user status if present
   */
  const status = () =>
    local.channel.recipient?.statusMessage((s) =>
      s === "Online"
        ? t`Online`
        : s === "Busy"
          ? t`Busy`
          : s === "Focus"
            ? t`Focus`
            : s === "Idle"
              ? t`Idle`
              : t`Offline`,
    ) ??
    // Home mockup: offline people read "не в сети"
    (local.channel.recipient && !local.channel.recipient.online
      ? t`Offline`
      : undefined);

  const recipient = () => local.channel.recipient;
  const mentions = () => local.channel.mentions?.size ?? 0;

  return (
    <a
      {...remote}
      href={`/channel/${local.channel.id}`}
      class={dmRow}
      aria-current={local.active ? "page" : undefined}
      data-unread={!local.active && local.channel.unread}
      data-muted={local.channel.muted}
      use:floating={{
        contextMenu: () =>
          local.channel.type === "DirectMessage" ? (
            <UserContextMenu user={recipient()!} channel={local.channel} />
          ) : (
            <ChannelContextMenu channel={local.channel} />
          ),
      }}
    >
      {/* Home mockup: 34px avatar (groups: rounded square), dot 10 + 3 at -2 */}
      <Switch>
        <Match when={local.channel.type === "Group"}>
          <Avatar
            size={34}
            shape="rounded-square"
            fallback={local.channel.name}
            src={local.channel.iconURL}
          />
        </Match>
        <Match when={local.channel.type === "DirectMessage"}>
          <PresenceAvatar
            size={34}
            src={local.channel.iconURL}
            fallback={recipient()?.displayName}
            presence={recipient()?.online ? recipient()?.presence : undefined}
            dot={10}
            dotBorder={3}
            dotOffset={-2}
          />
        </Match>
      </Switch>
      <span class={dmText}>
        <span class={dmName}>
          <Switch>
            <Match when={local.channel.type === "Group"}>
              <TextWithEmoji content={local.channel.name!} />
            </Match>
            <Match when={local.channel.type === "DirectMessage"}>
              {recipient()?.displayName}
            </Match>
          </Switch>
        </span>
        <span class={dmSub}>
          <Switch>
            <Match when={local.channel.type === "Group"}>
              <Plural
                value={local.channel.recipientIds.size}
                one="# member"
                other="# members"
              />
            </Match>
            <Match when={userActivity(local.channel.recipient)}>
              {(activity) => <ActivityLine activity={activity()} />}
            </Match>
            <Match when={status()}>
              <TextWithEmoji content={status()!} />
            </Match>
          </Switch>
        </span>
      </span>
      <Show when={!local.active && mentions()}>
        <span class={badge}>{mentions()}</span>
      </Show>
    </a>
  );
}

const dmRow = css({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "6px 10px",
  borderRadius: "8px",
  textDecoration: "none",
  color: "var(--md-sys-color-on-surface)",
  "--avatar-ring": "var(--md-sys-color-surface-container-low)",
  "&:hover": {
    background: "var(--md-sys-color-surface-container)",
    "--avatar-ring": "var(--md-sys-color-surface-container)",
  },
  "&[aria-current=page]": {
    background: "var(--md-sys-color-surface-container-highest)",
    "--avatar-ring": "var(--md-sys-color-surface-container-highest)",
  },
  "&[data-muted=true]": { opacity: 0.6 },
});

const dmText = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
});

const dmName = css({
  fontWeight: 500,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  "[data-unread=true] > span > &": { fontWeight: 600 },
});

const dmSub = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  "&:empty": { display: "none" },
});
