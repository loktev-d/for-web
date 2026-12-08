import { For, JSX, Show, createMemo, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { useNavigate } from "@solidjs/router";
import type { Channel, User } from "@stoat/lib";
import { css } from "styled-system/css";

import { UserContextMenu } from "@revolt/app";
import { useClient } from "@revolt/client";
import { useDevice } from "@revolt/common";
import { useModals } from "@revolt/modal";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { Avatar, Header } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";
import {
  ActivityElapsed,
  ActivityImage,
  ActivityLine,
  UserActivity,
  activityLines,
  userActivity,
} from "@revolt/ui/components/features/profiles/Activity";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

/**
 * zz: friends page as in the Stoyak Home mockup: tabs in the header,
 * incoming requests as cards, friend rows with message / call buttons and
 * a "who is in voice right now" column on the right
 */
export function Friends() {
  const { t } = useLingui();
  const client = useClient();
  const state = useState();
  const { layout } = useDevice();
  const { openModal } = useModals();

  const lists = createMemo(() => {
    const list = client()!.users.toList();
    const byName = (a: User, b: User) =>
      a.displayName.localeCompare(b.displayName);

    const friends = list
      .filter((user) => user.relationship === "Friend")
      .sort(byName);

    return {
      friends,
      online: friends.filter((user) => user.online),
      incoming: list
        .filter((user) => user.relationship === "Incoming")
        .sort(byName),
      outgoing: list
        .filter((user) => user.relationship === "Outgoing")
        .sort(byName),
      blocked: list
        .filter((user) => user.relationship === "Blocked")
        .sort(byName),
    };
  });

  const [page, setPage] = createSignal<
    "online" | "all" | "pending" | "blocked"
  >("online");

  const Tab = (props: {
    value: "online" | "all" | "pending" | "blocked";
    children: JSX.Element;
  }) => (
    <button
      type="button"
      class={tab}
      aria-pressed={page() === props.value}
      onClick={() => setPage(props.value)}
    >
      {props.children}
    </button>
  );

  return (
    <div class={base}>
      <Header placement="primary">
        {/* zz: phones: back to the Messages tab */}
        <Show when={layout() === "phone"}>
          <button
            type="button"
            class={backButton}
            aria-label={t`Back`}
            onClick={() => state.appDrawer()?.setShown(false)}
          >
            <Symbol size={22}>arrow_back</Symbol>
          </button>
        </Show>
        <div class={headerRow}>
          <span class={headerTitle}>
            <Trans>Friends</Trans>
          </span>
          <Tab value="online">
            <Trans>Online</Trans>
          </Tab>
          <Tab value="all">
            <Trans>All</Trans>
          </Tab>
          <Tab value="pending">
            <Trans>Pending</Trans>
            <Show when={lists().incoming.length}>
              <span class={badge}>{lists().incoming.length}</span>
            </Show>
          </Tab>
          <Tab value="blocked">
            <Trans>Blocked</Trans>
          </Tab>
          <button
            type="button"
            class={addButton}
            onClick={() => openModal({ type: "add_friend", client: client() })}
          >
            <Trans>Add friend</Trans>
          </button>
        </div>
      </Header>

      <div class={columns}>
        <div class={list} use:scrollable>
          <Show when={page() !== "blocked"}>
            <For each={lists().incoming}>
              {(user) => <RequestCard user={user} />}
            </For>
          </Show>

          <Show when={page() === "online"}>
            <Section title={t`Online`} users={lists().online} />
          </Show>
          <Show when={page() === "all"}>
            <Section title={t`All`} users={lists().friends} />
          </Show>
          <Show when={page() === "pending"}>
            <Show
              when={lists().outgoing.length}
              fallback={
                <Show when={!lists().incoming.length}>
                  <span class={empty}>
                    <Trans>Nobody here right now!</Trans>
                  </span>
                </Show>
              }
            >
              <Section title={t`Outgoing`} users={lists().outgoing} />
            </Show>
          </Show>
          <Show when={page() === "blocked"}>
            <Section title={t`Blocked`} users={lists().blocked} />
          </Show>
        </div>

        <VoiceNow />
      </div>
    </div>
  );
}

/**
 * Incoming friend request with accept / decline
 */
function RequestCard(props: { user: User }) {
  const { openModal } = useModals();

  return (
    <div class={requestCard}>
      <span
        class={clickable}
        onClick={() => openModal({ type: "user_profile", user: props.user })}
      >
        <Avatar
          size={40}
          src={props.user.animatedAvatarURL}
          fallback={props.user.displayName}
        />
      </span>
      <div class={rowText}>
        <span class={rowName}>{props.user.displayName}</span>
        <span class={rowSub}>
          <Trans>wants to be your friend</Trans>
        </span>
      </div>
      <button
        type="button"
        class={primaryButton}
        onClick={() => props.user.addFriend()}
      >
        <Trans>Accept</Trans>
      </button>
      <button
        type="button"
        class={secondaryButton}
        onClick={() => props.user.removeFriend()}
      >
        <Trans>Decline</Trans>
      </button>
    </div>
  );
}

/**
 * Header + rows
 */
function Section(props: { title: string; users: User[] }) {
  return (
    <>
      <div class={sectionTitle}>
        {props.title} — {props.users.length}
      </div>
      <For
        each={props.users}
        fallback={
          <span class={empty}>
            <Trans>Nobody here right now!</Trans>
          </span>
        }
      >
        {(user) => <FriendRow user={user} />}
      </For>
    </>
  );
}

/**
 * One person: avatar, name, status line, round message / call buttons
 */
function FriendRow(props: { user: User }) {
  const { t } = useLingui();
  const { openModal } = useModals();
  const navigate = useNavigate();
  const voice = useVoice();

  const status = () =>
    props.user.relationship === "Outgoing"
      ? t`Request sent`
      : props.user.statusMessage((s) =>
          s === "Online"
            ? t`Online`
            : s === "Busy"
              ? t`Busy`
              : s === "Focus"
                ? t`Focus`
                : s === "Idle"
                  ? t`Idle`
                  : t`Offline`,
        );

  async function openDm() {
    const channel = await props.user.openDM().catch(() => undefined);
    if (channel) navigate(channel.path);
    return channel;
  }

  async function call() {
    const channel = await openDm();
    if (channel) voice.connect(channel);
  }

  const RoundButton = (p: {
    label: string;
    icon: string;
    onClick: () => void;
  }) => (
    <button
      type="button"
      class={roundButton}
      aria-label={p.label}
      use:floating={{ tooltip: { placement: "top", content: p.label } }}
      onClick={(e) => {
        e.stopPropagation();
        p.onClick();
      }}
    >
      <Symbol size={18}>{p.icon}</Symbol>
    </button>
  );

  return (
    <div
      class={friendRow}
      role="button"
      tabindex="0"
      use:floating={{
        contextMenu: () => <UserContextMenu user={props.user} />,
      }}
      onClick={() => openModal({ type: "user_profile", user: props.user })}
    >
      {/* Home mockup: 40px avatar, dot 11 + 3px border at -2px */}
      <PresenceAvatar
        size={40}
        src={props.user.animatedAvatarURL}
        fallback={props.user.displayName}
        presence={
          props.user.relationship === "Friend" ? props.user.presence : undefined
        }
        dot={11}
        dotBorder={3}
        dotOffset={-2}
      />
      <div class={rowText}>
        <span class={rowName}>{props.user.displayName}</span>
        <Show
          when={userActivity(props.user)}
          fallback={
            <Show when={status()}>
              <span class={rowSub}>{status()}</span>
            </Show>
          }
        >
          {(activity) => (
            <span class={rowSub}>
              <ActivityLine activity={activity()} />
            </span>
          )}
        </Show>
      </div>
      <Show when={props.user.relationship === "Friend"}>
        <RoundButton
          label={t`Write to ${props.user.displayName}`}
          icon="chat_bubble"
          onClick={openDm}
        />
        <RoundButton
          label={t`Call ${props.user.displayName}`}
          icon="call"
          onClick={call}
        />
      </Show>
      <Show when={props.user.relationship === "Outgoing"}>
        <RoundButton
          label={t`Cancel friend request`}
          icon="close"
          onClick={() => props.user.removeFriend()}
        />
      </Show>
      <Show when={props.user.relationship === "Blocked"}>
        <RoundButton
          label={t`Unblock`}
          icon="lock_open"
          onClick={() => props.user.unblockUser()}
        />
      </Show>
    </div>
  );
}

/**
 * Right column: "Now playing" as in the mockup (who plays what and in which
 * voice channel), then every voice channel with people in it, with "Join"
 */
function VoiceNow() {
  const client = useClient();

  const players = createMemo(() =>
    client()
      .users.filter((user) => !user.self && !!userActivity(user))
      .sort((a, b) => a.displayName.localeCompare(b.displayName)),
  );

  const rooms = createMemo(() =>
    client()
      .channels.filter(
        (channel) => channel.isVoice && channel.voiceParticipants.size > 0,
      )
      .sort((a, b) => b.voiceParticipants.size - a.voiceParticipants.size),
  );

  return (
    <aside class={aside}>
      <Show when={players().length}>
        <h2 class={asideTitle}>
          <Trans>Now playing</Trans>
        </h2>
        <For each={players()}>
          {(user) => <Player user={user} activity={userActivity(user)!} />}
        </For>
      </Show>
      <h2 class={asideTitle} data-second={players().length > 0}>
        <Trans>In voice now</Trans>
      </h2>
      <For
        each={rooms()}
        fallback={
          <p class={asideNote}>
            <Trans>Nobody is in voice right now.</Trans>
          </p>
        }
      >
        {(channel) => <VoiceRoom channel={channel} />}
      </For>
    </aside>
  );
}

/**
 * One player: who and how long, the game, the voice channel they sit in.
 * Without Rich Presence lines and voice it is the short mockup card
 * (picture, game, "name · 37 min")
 */
function Player(props: { user: User; activity: UserActivity }) {
  const client = useClient();
  const navigate = useNavigate();
  const voice = useVoice();
  const { openModal } = useModals();

  const voiceRoom = () =>
    client().channels.find(
      (channel) =>
        channel.isVoice && channel.voiceParticipants.has(props.user.id),
    );
  const lines = () => activityLines(props.activity);
  const short = () => !lines() && !voiceRoom();
  const open = () => openModal({ type: "user_profile", user: props.user });

  return (
    <div class={room}>
      <Show when={!short()}>
        <button type="button" class={person} data-link onClick={open}>
          <Avatar
            size={32}
            src={props.user.animatedAvatarURL}
            fallback={props.user.displayName}
          />
          <span class={playerName}>
            <span class={rowName}>{props.user.displayName}</span>
            <span class={playTime}>
              <ActivityElapsed startedAt={props.activity.started_at} bare />
            </span>
          </span>
        </button>
      </Show>
      <div
        class={game}
        role={short() ? "button" : undefined}
        onClick={() => short() && open()}
      >
        <ActivityImage
          activity={props.activity}
          size={52}
          background="var(--md-sys-color-surface-container-high)"
        />
        <span class={playerName}>
          <span class={rowName}>{props.activity.name}</span>
          <span class={rowSub}>
            <Show when={short()} fallback={lines()}>
              {props.user.displayName}
              <Show when={props.activity.started_at}>
                {" · "}
                <ActivityElapsed startedAt={props.activity.started_at} bare />
              </Show>
            </Show>
          </span>
        </span>
      </div>
      <Show when={voiceRoom()}>
        {(channel) => (
          <div class={roomBar}>
            <Symbol size={15} color="var(--brand-presence-online)">
              volume_up
            </Symbol>
            <span class={roomName}>
              <span class={rowSub}>
                <Trans>in voice</Trans>{" "}
              </span>
              {channel().name ?? channel().recipient?.displayName}
            </span>
            <Show
              when={voice.channel()?.id !== channel().id}
              fallback={
                <span class={joined}>
                  <Trans>You're here</Trans>
                </span>
              }
            >
              <button
                type="button"
                class={joinLink}
                onClick={() => {
                  navigate(channel().path);
                  voice.connect(channel());
                }}
              >
                <Trans>Join voice</Trans>
              </button>
            </Show>
          </div>
        )}
      </Show>
    </div>
  );
}

function VoiceRoom(props: { channel: Channel }) {
  const { t } = useLingui();
  const client = useClient();
  const navigate = useNavigate();
  const voice = useVoice();

  const here = () => voice.channel()?.id === props.channel.id;
  const where = () =>
    props.channel.server?.name ??
    (props.channel.type === "DirectMessage"
      ? t`Direct Messages`
      : props.channel.name);

  return (
    <div class={room}>
      <For each={[...props.channel.voiceParticipants.values()]}>
        {(participant) => {
          const user = () => client().users.get(participant.userId);
          return (
            <div class={person}>
              <Avatar
                size={32}
                src={user()?.animatedAvatarURL}
                fallback={user()?.displayName}
              />
              <span class={rowName}>{user()?.displayName}</span>
              <Show when={participant.isScreensharing()}>
                <span class={live}>LIVE</span>
              </Show>
            </div>
          );
        }}
      </For>
      <div class={roomBar}>
        <Symbol size={15} color="var(--brand-presence-online)">
          volume_up
        </Symbol>
        <span class={roomName}>
          <Show when={props.channel.type !== "DirectMessage"}>
            {props.channel.name}
            <span class={rowSub}> · </span>
          </Show>
          <span class={rowSub}>{where()}</span>
        </span>
        <Show
          when={!here()}
          fallback={
            <span class={joined}>
              <Trans>You're here</Trans>
            </span>
          }
        >
          <button
            type="button"
            class={joinLink}
            onClick={() => {
              navigate(props.channel.path);
              voice.connect(props.channel);
            }}
          >
            <Trans>Join voice</Trans>
          </button>
        </Show>
      </div>
    </div>
  );
}

const base = css({
  width: "100%",
  color: "var(--md-sys-color-on-surface)",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  background: "var(--md-sys-color-surface-container-high)",
});

const headerRow = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  gap: "8px",
  // zz: phones: the tabs scroll sideways
  _phone: {
    overflowX: "auto",
    scrollbarWidth: "none",
    "& > *": { flexShrink: 0 },
  },
});

const backButton = css({
  flexShrink: 0,
  width: "44px",
  height: "44px",
  display: "grid",
  placeItems: "center",
  padding: 0,
  border: 0,
  borderRadius: "10px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface)",
  background: "transparent",
});

const headerTitle = css({
  fontSize: "15px",
  fontWeight: 600,
  marginRight: "12px",
});

const tab = css({
  height: "32px",
  paddingInline: "12px",
  display: "flex",
  alignItems: "center",
  gap: "6px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 500,
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": { color: "var(--md-sys-color-on-surface)" },
  "&[aria-pressed=true]": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
});

const badge = css({
  minWidth: "18px",
  height: "18px",
  paddingInline: "5px",
  borderRadius: "9px",
  display: "grid",
  placeItems: "center",
  fontSize: "11px",
  fontWeight: 700,
  color: "var(--md-sys-color-on-error)",
  background: "var(--md-sys-color-error)",
});

const baseButton = {
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
} as const;

const addButton = css({
  ...baseButton,
  marginLeft: "auto",
  height: "32px",
  paddingInline: "14px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-primary)",
  background: "var(--md-sys-color-primary)",
  "&:hover": { background: "var(--md-sys-color-primary-fixed)" },
});

const primaryButton = css({
  ...baseButton,
  height: "34px",
  paddingInline: "14px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-primary)",
  background: "var(--md-sys-color-primary)",
  "&:hover": { background: "var(--md-sys-color-primary-fixed)" },
});

const secondaryButton = css({
  ...baseButton,
  height: "34px",
  paddingInline: "14px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  "&:hover": { background: "var(--md-sys-color-surface-bright)" },
});

const columns = css({
  flexGrow: 1,
  minHeight: 0,
  display: "flex",
});

const list = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  padding: "16px 24px",
  _phone: { padding: "12px 8px" },
});

const requestCard = css({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "12px 14px",
  marginBottom: "12px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container)",
});

const clickable = css({ cursor: "pointer", display: "flex" });

const sectionTitle = css({
  padding: "0 4px 6px",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-outline)",
});

const friendRow = css({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "10px",
  borderRadius: "10px",
  borderTop: "1px solid var(--md-sys-color-surface-container-highest)",
  cursor: "pointer",
  "--avatar-ring": "var(--md-sys-color-surface-container-high)",
  "&:hover": {
    "--avatar-ring": "var(--md-sys-color-surface-container)",
    borderTopColor: "transparent",
    background: "var(--md-sys-color-surface-container)",
  },
  "&:hover + &": { borderTopColor: "transparent" },
});

const rowText = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
});

const rowName = css({
  fontWeight: 600,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const rowSub = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const roundButton = css({
  flexShrink: 0,
  width: "38px",
  height: "38px",
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "50%",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  "&:hover": { background: "var(--md-sys-color-surface-bright)" },
});

const empty = css({
  padding: "8px 4px",
  fontSize: "13px",
  color: "var(--md-sys-color-outline)",
});

const aside = css({
  width: "320px",
  flexShrink: 0,
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  padding: "20px 16px",
  overflowY: "auto",
  background: "var(--md-sys-color-surface-container-low)",
  "@media (max-width: 1100px)": { display: "none" },
});

const asideTitle = css({
  margin: 0,
  "&[data-second=true]": { marginTop: "12px" },
  color: "var(--md-sys-color-on-surface)",
  fontSize: "16px",
  fontWeight: 600,
});

const asideNote = css({
  margin: 0,
  fontSize: "13px",
  lineHeight: 1.5,
  color: "var(--md-sys-color-outline)",
});

const room = css({
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  padding: "14px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container-high)",
});

const person = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  minWidth: 0,
  "&[data-link]": {
    padding: 0,
    border: 0,
    textAlign: "start",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: "inherit",
    color: "inherit",
    background: "transparent",
  },
});

const playerName = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  minWidth: 0,
  "& > span": {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

const playTime = css({
  fontSize: "12px",
  color: "var(--md-sys-color-tertiary)",
});

const game = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minWidth: 0,
  "&[role=button]": { cursor: "pointer" },
});

const live = css({
  marginLeft: "auto",
  padding: "1px 5px",
  borderRadius: "4px",
  fontSize: "10px",
  fontWeight: 700,
  letterSpacing: "0.04em",
  color: "white",
  background: "var(--md-sys-color-error)",
});

const roomBar = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  padding: "8px 10px",
  borderRadius: "8px",
  fontSize: "13px",
  background: "var(--md-sys-color-surface-container)",
});

const roomName = css({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const joinLink = css({
  marginLeft: "auto",
  padding: 0,
  border: 0,
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 600,
  color: "var(--md-sys-color-primary)",
  background: "transparent",
  "&:hover": { color: "var(--md-sys-color-on-primary-container)" },
});

const joined = css({
  marginLeft: "auto",
  flexShrink: 0,
  fontSize: "12px",
  color: "var(--brand-presence-online)",
});
