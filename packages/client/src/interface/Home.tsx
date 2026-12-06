import {
  For,
  Show,
  createMemo,
  createSignal,
  onCleanup,
  onMount,
} from "solid-js";

import { Plural, Trans, useLingui } from "@lingui/solid/macro";
import type { Channel, User } from "@stoat/lib";
import { css } from "styled-system/css";

import { UserContextMenu } from "@revolt/app";
import { useClient } from "@revolt/client";
import { CONFIGURATION } from "@revolt/common";
import { useModals } from "@revolt/modal";
import { useNavigate } from "@revolt/routing";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { Avatar, Header, Symbol } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";

import { HeaderIcon } from "./common/CommonHeader";

/**
 * zz: home page as the "Главная: лобби" mockup: who is in voice right now
 * (with one-click join), friends online and what is unread
 */
export function HomePage() {
  const client = useClient();
  const state = useState();
  const { t } = useLingui();
  const { openModal } = useModals();

  // ticks once a minute: greeting and "in voice for" durations
  const [now, setNow] = createSignal(Date.now());
  const tick = setInterval(() => setNow(Date.now()), 60_000);
  onCleanup(() => clearInterval(tick));

  // is our server answering?
  const [serverUp, setServerUp] = createSignal<boolean>();
  onMount(() => {
    fetch(CONFIGURATION.DEFAULT_API_URL, { cache: "no-store" })
      .then((res) => setServerUp(res.ok))
      .catch(() => setServerUp(false));
  });

  const name = () => client().user?.displayName ?? "";

  const greeting = () => {
    const hour = new Date(now()).getHours();
    if (hour >= 5 && hour < 12) return t`Good morning, ${name()}`;
    if (hour >= 12 && hour < 18) return t`Good afternoon, ${name()}`;
    if (hour >= 18 && hour < 23) return t`Good evening, ${name()}`;
    return t`Good night, ${name()}`;
  };

  const rooms = createMemo(() =>
    client()
      .channels.filter(
        (channel) => channel.isVoice && channel.voiceParticipants.size > 0,
      )
      .sort((a, b) => b.voiceParticipants.size - a.voiceParticipants.size),
  );

  const online = createMemo(() =>
    client()
      .users.filter((user) => user.relationship === "Friend" && user.online)
      .sort((a, b) => a.displayName.localeCompare(b.displayName)),
  );

  const unread = createMemo(() =>
    client()
      .channels.filter(
        (channel) =>
          channel.unread && !state.notifications.isChannelMuted(channel),
      )
      .sort(
        (a, b) =>
          (b.mentions?.size ?? 0) - (a.mentions?.size ?? 0) ||
          +(b.lastMessageAt ?? b.updatedAt) - +(a.lastMessageAt ?? a.updatedAt),
      )
      .slice(0, 5),
  );

  /** where each user sits in voice right now */
  const voiceOf = createMemo(() => {
    const map = new Map<string, Channel>();
    for (const channel of rooms())
      for (const id of channel.voiceParticipants.keys()) map.set(id, channel);
    return map;
  });

  return (
    <div class={base}>
      <Header placement="primary">
        <HeaderIcon>
          <Symbol size={22}>home</Symbol>
        </HeaderIcon>
        <Trans>Home</Trans>
        <Show when={serverUp() !== undefined}>
          <span class={serverStatus}>
            <span
              class={statusDot}
              style={{
                background: serverUp()
                  ? "var(--brand-presence-online)"
                  : "var(--md-sys-color-error)",
              }}
            />
            {serverUp()
              ? t`${CONFIGURATION.DEFAULT_HOST} is up`
              : t`${CONFIGURATION.DEFAULT_HOST} is not answering`}
          </span>
        </Show>
      </Header>

      <div use:scrollable={{ class: scroller }}>
        <div class={column}>
          <div class={intro}>
            <h1 class={title}>{greeting()}</h1>
            <p class={subtitle}>
              <Plural
                value={online().length}
                one="# friend online"
                other="# friends online"
              />
              {" · "}
              <Show
                when={rooms().length}
                fallback={<Trans>nobody in voice</Trans>}
              >
                <Plural
                  value={rooms().length}
                  one="people in voice in # channel"
                  other="people in voice in # channels"
                />
              </Show>
            </p>
          </div>

          <section class={section}>
            <h2 class={sectionTitle}>
              <Trans>In voice now</Trans>
            </h2>
            <div class={grid}>
              <For each={rooms()} fallback={<EmptyVoice />}>
                {(channel) => <VoiceCard channel={channel} now={now()} />}
              </For>
            </div>
          </section>

          <div class={lists}>
            <section class={section}>
              <h2 class={sectionTitle}>
                <Trans>Online</Trans> — {online().length}
              </h2>
              <div class={card}>
                <For
                  each={online()}
                  fallback={
                    <span class={empty}>
                      <Trans>Nobody is online</Trans>
                    </span>
                  }
                >
                  {(user) => (
                    <FriendRow user={user} voice={voiceOf().get(user.id)} />
                  )}
                </For>
              </div>
            </section>

            <section class={section}>
              <h2 class={sectionTitle}>
                <Trans>Unread</Trans>
              </h2>
              <div class={card}>
                <For
                  each={unread()}
                  fallback={
                    <span class={empty}>
                      <Trans>All caught up</Trans>
                    </span>
                  }
                >
                  {(channel) => <UnreadRow channel={channel} />}
                </For>
              </div>
            </section>
          </div>

          <div class={actions}>
            <button
              type="button"
              class={quietButton}
              onClick={() =>
                openModal({ type: "create_group_or_server", client: client() })
              }
            >
              <Symbol size={16}>add</Symbol>
              <Trans>Create a server</Trans>
            </button>
            <button
              type="button"
              class={quietButton}
              onClick={() =>
                openModal({ type: "add_friend", client: client() })
              }
            >
              <Symbol size={16}>person_add</Symbol>
              <Trans>Add a friend</Trans>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Format a duration in minutes as "1 h 12 min" / "12 min"
 */
function useDuration() {
  const { t } = useLingui();
  return (since: Date, now: number) => {
    const minutes = Math.max(0, Math.floor((now - +since) / 60_000));
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h ? t`${h} h ${m} min` : t`${m} min`;
  };
}

/**
 * One voice channel with people in it
 */
function VoiceCard(props: { channel: Channel; now: number }) {
  const { t } = useLingui();
  const client = useClient();
  const navigate = useNavigate();
  const voice = useVoice();
  const duration = useDuration();

  const participants = () => [...props.channel.voiceParticipants.values()];
  const users = () =>
    participants().map((p) => client().users.get(p.userId) as User | undefined);
  const streamer = () => {
    const p = participants().find((p) => p.isScreensharing());
    return p && client().users.get(p.userId);
  };
  const since = () =>
    participants().reduce<Date | undefined>(
      (min, p) => (!min || p.joinedAt < min ? p.joinedAt : min),
      undefined,
    );
  const here = () => voice.channel()?.id === props.channel.id;

  const place = () =>
    props.channel.server?.name ??
    (props.channel.type === "DirectMessage" ? t`Direct Messages` : t`Group`);

  const channelName = () =>
    props.channel.type === "DirectMessage"
      ? props.channel.recipient?.displayName
      : props.channel.name;

  const footnote = () => {
    const time = since() ? duration(since()!, props.now) : "";
    const s = streamer();
    return s ? t`${s.displayName} is sharing their screen · ${time}` : time;
  };

  return (
    <article class={voiceCard}>
      <div class={voiceHead}>
        <span class={voiceIcon}>
          <Symbol size={18}>volume_up</Symbol>
        </span>
        <div class={voiceText}>
          <span class={voiceName}>{channelName()}</span>
          <span class={voicePlace}>{place()}</span>
        </div>
        <Show when={streamer()}>
          <span class={live}>LIVE</span>
        </Show>
      </div>
      <div class={people}>
        <div class={stack}>
          <For each={users().slice(0, 5)}>
            {(user) => (
              <span class={stackItem}>
                <Avatar
                  size={32}
                  src={user?.animatedAvatarURL}
                  fallback={user?.displayName}
                />
              </span>
            )}
          </For>
        </div>
        <span class={names}>
          {users()
            .map((user) => user?.displayName)
            .filter(Boolean)
            .join(", ")}
        </span>
      </div>
      <div class={voiceFoot}>
        <span class={footnoteText}>{footnote()}</span>
        <Show
          when={!here()}
          fallback={
            <span class={hereText}>
              <Trans>You're here</Trans>
            </span>
          }
        >
          <button
            type="button"
            class={joinButton}
            onClick={() => {
              navigate(props.channel.path);
              voice.connect(props.channel);
            }}
          >
            <Trans>Hop in</Trans>
          </button>
        </Show>
      </div>
    </article>
  );
}

/**
 * Nobody is in voice
 */
function EmptyVoice() {
  return (
    <div class={emptyVoice}>
      <span class={voiceName}>
        <Trans>Nobody in voice</Trans>
      </span>
      <span class={footnoteText}>
        <Trans>When someone joins a voice channel, it shows up here.</Trans>
      </span>
    </div>
  );
}

/**
 * Friend who is online: status (or where in voice), message / call
 */
function FriendRow(props: { user: User; voice?: Channel }) {
  const { t } = useLingui();
  const { openModal } = useModals();
  const navigate = useNavigate();
  const voice = useVoice();

  const status = () =>
    props.voice
      ? t`in voice · ${props.voice.name ?? ""}`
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

  return (
    <div
      class={row}
      role="button"
      tabindex="0"
      use:floating={{
        contextMenu: () => <UserContextMenu user={props.user} />,
      }}
      onClick={() => openModal({ type: "user_profile", user: props.user })}
    >
      <PresenceAvatar
        size={36}
        src={props.user.animatedAvatarURL}
        fallback={props.user.displayName}
        presence={props.user.presence}
        dot={10}
        dotBorder={3}
        dotOffset={-2}
      />
      <div class={rowText}>
        <span class={rowName}>{props.user.displayName}</span>
        <span class={rowSub}>{status()}</span>
      </div>
      <button
        type="button"
        class={roundButton}
        aria-label={t`Write to ${props.user.displayName}`}
        use:floating={{
          tooltip: {
            placement: "top",
            content: t`Write to ${props.user.displayName}`,
          },
        }}
        onClick={(e) => {
          e.stopPropagation();
          openDm();
        }}
      >
        <Symbol size={16}>chat_bubble</Symbol>
      </button>
      <button
        type="button"
        class={roundButton}
        aria-label={t`Call ${props.user.displayName}`}
        use:floating={{
          tooltip: {
            placement: "top",
            content: t`Call ${props.user.displayName}`,
          },
        }}
        onClick={(e) => {
          e.stopPropagation();
          call();
        }}
      >
        <Symbol size={16}>call</Symbol>
      </button>
    </div>
  );
}

/**
 * Unread conversation: where, the last message if it is loaded, mentions
 */
function UnreadRow(props: { channel: Channel }) {
  const navigate = useNavigate();

  const dm = () => props.channel.type === "DirectMessage";
  const title = () =>
    dm() ? props.channel.recipient?.displayName : props.channel.name;

  const line = () => {
    const message = props.channel.lastMessage;
    const text = message
      ? `${message.author?.displayName ?? message.username ?? ""}: ${message.content ?? ""}`
      : "";
    const place = props.channel.server?.name;
    return [place, dm() ? message?.content : text].filter(Boolean).join(" · ");
  };

  return (
    <a
      class={row}
      href={props.channel.path}
      onClick={(e) => {
        e.preventDefault();
        navigate(props.channel.path);
      }}
    >
      <Show
        when={dm() || props.channel.type === "Group"}
        fallback={
          <span class={glyphTile}>
            <Show when={props.channel.isVoice} fallback="#">
              <Symbol size={18}>volume_up</Symbol>
            </Show>
          </span>
        }
      >
        <span
          class={css({ flexShrink: 0, display: "block" })}
          style={{ "border-radius": dm() ? "50%" : "10px" }}
        >
          <Avatar
            size={36}
            src={
              dm()
                ? props.channel.recipient?.animatedAvatarURL
                : props.channel.iconURL
            }
            fallback={title()}
            shape={dm() ? "circle" : "rounded-square"}
          />
        </span>
      </Show>
      <div class={rowText}>
        <span class={rowName}>{title()}</span>
        <Show when={line()}>
          <span class={rowSub}>{line()}</span>
        </Show>
      </div>
      <Show when={props.channel.mentions?.size}>
        <span class={mentionBadge}>{props.channel.mentions!.size}</span>
      </Show>
      <Symbol size={16} color="var(--md-sys-color-outline)">
        chevron_right
      </Symbol>
    </a>
  );
}

/* Lobby mockup values */

const base = css({
  width: "100%",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-high)",
});

const serverStatus = css({
  marginInlineStart: "auto",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  fontSize: "12px",
  fontWeight: 400,
  color: "var(--md-sys-color-on-surface-variant)",
});

const statusDot = css({
  width: "8px",
  height: "8px",
  borderRadius: "50%",
  flexShrink: 0,
});

const scroller = css({
  flexGrow: 1,
  minHeight: 0,
});

const column = css({
  width: "100%",
  maxWidth: "960px",
  boxSizing: "border-box",
  margin: "0 auto",
  padding: "32px 40px",
  display: "flex",
  flexDirection: "column",
  gap: "28px",
  _phone: { padding: "20px 16px" },
});

const intro = css({ display: "flex", flexDirection: "column", gap: "6px" });

const title = css({
  margin: 0,
  fontSize: "26px",
  fontWeight: 700,
  letterSpacing: "-0.01em",
});

const subtitle = css({
  margin: 0,
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const section = css({ display: "flex", flexDirection: "column", gap: "10px" });

const sectionTitle = css({
  margin: "0 4px",
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-on-surface-variant)",
});

const grid = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "12px",
  _phone: { gridTemplateColumns: "minmax(0, 1fr)" },
});

const voiceCard = css({
  padding: "16px",
  borderRadius: "14px",
  background: "var(--md-sys-color-surface-container)",
  display: "flex",
  flexDirection: "column",
  gap: "14px",
  minWidth: 0,
});

const voiceHead = css({
  display: "flex",
  alignItems: "flex-start",
  gap: "10px",
});

const voiceIcon = css({
  width: "36px",
  height: "36px",
  borderRadius: "10px",
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  background: "#17201a",
  color: "var(--brand-presence-online)",
});

const voiceText = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  minWidth: 0,
  flexGrow: 1,
});

const voiceName = css({
  fontSize: "15px",
  fontWeight: 600,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const voicePlace = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const live = css({
  padding: "3px 7px",
  borderRadius: "5px",
  background: "#e5484d",
  color: "#fff",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.04em",
  lineHeight: "normal",
});

const people = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  minWidth: 0,
});

const stack = css({ display: "flex", flexShrink: 0 });

const stackItem = css({
  display: "block",
  borderRadius: "50%",
  boxShadow: "0 0 0 3px var(--md-sys-color-surface-container)",
  "& + &": { marginInlineStart: "-8px" },
});

const names = css({
  fontSize: "13px",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const voiceFoot = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  marginTop: "auto",
});

const footnoteText = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
  lineHeight: 1.45,
  minWidth: 0,
});

const joinButton = css({
  marginInlineStart: "auto",
  flexShrink: 0,
  height: "34px",
  padding: "0 16px",
  borderRadius: "8px",
  border: 0,
  background: "var(--md-sys-color-primary)",
  color: "var(--md-sys-color-on-primary)",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 600,
  cursor: "pointer",
});

const hereText = css({
  marginInlineStart: "auto",
  flexShrink: 0,
  fontSize: "13px",
  fontWeight: 600,
  color: "var(--brand-presence-online)",
});

const emptyVoice = css({
  padding: "16px",
  borderRadius: "14px",
  border: "1px dashed #3a3d44",
  display: "flex",
  flexDirection: "column",
  gap: "10px",
});

const lists = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "24px",
  _tablet: { gridTemplateColumns: "minmax(0, 1fr)" },
});

const card = css({
  borderRadius: "14px",
  background: "var(--md-sys-color-surface-container-low)",
  overflow: "hidden",
});

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minHeight: "60px",
  padding: "0 14px",
  borderBottom: "1px solid var(--md-sys-color-surface-container)",
  color: "var(--md-sys-color-on-surface)",
  textDecoration: "none",
  cursor: "pointer",
  "&:hover": {
    background:
      "color-mix(in srgb, var(--md-sys-color-surface-container) 60%, transparent)",
  },
});

const rowText = css({
  display: "flex",
  flexDirection: "column",
  flexGrow: 1,
  minWidth: 0,
});

const rowName = css({
  fontSize: "14px",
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
  width: "34px",
  height: "34px",
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  borderRadius: "50%",
  border: 0,
  background: "var(--md-sys-color-surface-container-highest)",
  color: "var(--md-sys-color-on-surface)",
  cursor: "pointer",
});

const glyphTile = css({
  width: "36px",
  height: "36px",
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  borderRadius: "10px",
  background: "var(--md-sys-color-surface-container-highest)",
  color: "var(--md-sys-color-on-surface-variant)",
  fontSize: "17px",
});

const mentionBadge = css({
  minWidth: "20px",
  height: "20px",
  padding: "0 6px",
  boxSizing: "border-box",
  borderRadius: "10px",
  background: "#f05252",
  color: "#fff",
  fontSize: "12px",
  fontWeight: 700,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
});

const empty = css({
  display: "block",
  padding: "20px 14px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const actions = css({ display: "flex", gap: "10px", flexWrap: "wrap" });

const quietButton = css({
  height: "36px",
  padding: "0 14px",
  borderRadius: "8px",
  border: 0,
  display: "flex",
  alignItems: "center",
  gap: "8px",
  background: "var(--md-sys-color-surface-container-highest)",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 500,
  cursor: "pointer",
});
