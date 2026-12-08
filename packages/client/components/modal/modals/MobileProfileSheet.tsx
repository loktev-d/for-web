import { useQuery } from "@tanstack/solid-query";
import { For, JSX, Show, createResource, createSignal } from "solid-js";
import { Portal } from "solid-js/web";
import { Motion, Presence } from "solid-motionone";

import { Trans, useLingui } from "@lingui/solid/macro";
import { useNavigate } from "@solidjs/router";
import { PublicBot, ServerMember, User } from "@stoat/lib";
import { css } from "styled-system/css";

import { UserContextMenu } from "@revolt/app";
import { useClient } from "@revolt/client";
import { Markdown } from "@revolt/markdown";
import { useVoice } from "@revolt/rtc";
import { Avatar, DialogProps, Profile } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";
import {
  ActivityBlock,
  userActivity,
} from "@revolt/ui/components/features/profiles/Activity";
import {
  ProfileRoleChips,
  useMutuals,
  useShortDate,
} from "@revolt/ui/components/features/profiles/StoyakProfile";
import { useAvatarTint } from "@revolt/ui/components/utils/avatarTint";

import { useModals } from "..";

/**
 * zz: profile as a bottom sheet on phones (MobileProfile mockup): banner
 * with a grabber, 84px avatar, name block, three big action tiles, then
 * about / mutuals / roles
 */
export function MobileProfileSheet(
  props: DialogProps & { user: User; member?: ServerMember },
) {
  const { t } = useLingui();
  const client = useClient();
  const voice = useVoice();
  const navigate = useNavigate();
  const { openModal } = useModals();
  const shortDate = useShortDate();

  const query = useQuery(() => ({
    queryKey: ["profile", props.user.id],
    queryFn: () => props.user.fetchProfile(),
  }));
  const mutuals = useMutuals(() => props.user);
  const tint = useAvatarTint(
    () => props.user.avatarURL,
    () => props.user.id,
  );

  const [publicBot] = createResource(
    () => props.user.bot && props.user.id,
    (id) =>
      client()
        .bots.fetchPublic(id)
        .then((b) => (b instanceof PublicBot ? b : new PublicBot(client(), b)))
        .catch(() => {}),
  );

  const name = () => props.member?.displayName ?? props.user.displayName;
  const pronouns = () => props.member?.pronouns ?? props.user.pronouns;

  const canEdit = () =>
    props.member
      ? props.user.self
        ? props.member.server!.havePermission("ChangeNickname") ||
          props.member.server!.havePermission("ChangeAvatar")
        : (props.member.server!.havePermission("ManageNicknames") ||
            props.member.server!.havePermission("RemoveAvatars")) &&
          props.member.inferiorTo(props.member.server!.member!)
      : props.user.self;

  const hasRoles = () =>
    !!props.member?.orderedRoles.some((r) =>
      props.member?.server ? props.member.server.roles.has(r.id) : true,
    );

  async function openDm() {
    const channel = await props.user.openDM().catch(() => undefined);
    if (!channel) return;
    navigate(channel.path);
    props.onClose();
    return channel;
  }

  async function call() {
    const channel = await openDm();
    if (channel) voice.connect(channel);
  }

  function copyUsername() {
    navigator.clipboard.writeText(
      `${props.user.username}#${props.user.discriminator}`,
    );
  }

  // drag the banner down to close
  const [dragY, setDragY] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);
  let startY = 0;
  let sheet!: HTMLDivElement;

  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0) return;
    startY = e.clientY;
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent) {
    if (dragging()) setDragY(Math.max(0, e.clientY - startY));
  }

  function onPointerUp() {
    if (!dragging()) return;
    setDragging(false);
    // a tap opens the banner, a long enough drag closes the sheet
    if (dragY() > sheet.getBoundingClientRect().height * 0.25) props.onClose();
    else if (dragY() < 4 && query.data?.banner)
      openModal({ type: "image_viewer", file: query.data.banner });
    setDragY(0);
  }

  const tiles = (): {
    label: string;
    icon: JSX.Element;
    primary?: boolean;
    onClick?: () => void;
    more?: boolean;
  }[] => [
    ...(props.user.self
      ? []
      : [
          {
            label: t`Send a message`,
            icon: <path d={MESSAGE} />,
            primary: true,
            onClick: openDm,
          },
        ]),
    ...(props.user.self || props.user.bot
      ? []
      : [{ label: t`Call`, icon: <path d={PHONE} />, onClick: call }]),
    ...(props.user.relationship === "None" &&
    !props.user.bot &&
    !props.user.self
      ? [
          {
            label: t`Add Friend`,
            icon: <path d={ADD_FRIEND} />,
            onClick: () => props.user.addFriend(),
          },
        ]
      : []),
    ...(props.user.relationship === "Incoming"
      ? [
          {
            label: t`Accept`,
            icon: <path d={ADD_FRIEND} />,
            onClick: () => props.user.addFriend(),
          },
        ]
      : []),
    ...(props.user.relationship === "Outgoing"
      ? [
          {
            label: t`Cancel friend request`,
            icon: <path d={ADD_FRIEND} />,
            onClick: () => props.user.removeFriend(),
          },
        ]
      : []),
    ...(publicBot()
      ? [
          {
            label: t`Add Bot`,
            icon: <path d="M12 5v14M5 12h14" />,
            onClick: () => openModal({ type: "add_bot", invite: publicBot()! }),
          },
        ]
      : []),
    ...(canEdit()
      ? [
          {
            label: t`Edit`,
            icon: <path d={EDIT} />,
            onClick: () => {
              openModal(
                props.member
                  ? { type: "server_identity", member: props.member }
                  : {
                      type: "settings",
                      config: "user",
                      context: { page: "profile" },
                    },
              );
              if (!props.member) props.onClose();
            },
          },
        ]
      : []),
    { label: t`More`, icon: null, more: true },
  ];

  return (
    <Portal mount={document.getElementById("floating")!}>
      <Presence>
        <Show when={props.show}>
          <Motion.div
            class={scrim}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => props.onClose()}
          />
          <Motion.div
            class={holder}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.25, easing: [0.05, 0.7, 0.1, 1.0] }}
          >
            <div
              ref={sheet}
              role="dialog"
              aria-label={t`Profile of ${name()}`}
              class={sheetBase}
              style={{
                transform: `translateY(${dragY()}px)`,
                transition: dragging() ? "none" : "transform 0.2s ease-out",
              }}
            >
              <div
                class={banner}
                style={{
                  "background-color": tint(),
                  "background-image": query.data?.animatedBannerURL
                    ? `url('${query.data.animatedBannerURL}')`
                    : undefined,
                }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                  setDragging(false);
                  setDragY(0);
                }}
              >
                <span aria-hidden="true" class={grabber} />
              </div>

              <div class={body}>
                {/* MobileProfile mockup: 84px with a 6px ring, dot 16 + 4 at 3px */}
                <div class={avatarBox}>
                  <PresenceAvatar
                    size={72}
                    ring={6}
                    src={props.user.animatedAvatarURL}
                    fallback={props.user.username}
                    presence={props.user.presence}
                    dot={16}
                    dotBorder={4}
                    dotOffset={3}
                    interactive={!!props.user.avatar}
                    onClick={() => {
                      if (props.user.avatar)
                        openModal({
                          type: "image_viewer",
                          file: props.user.avatar,
                        });
                    }}
                  />
                </div>

                <div class={nameBlock}>
                  <span class={displayName}>{name()}</span>
                  <span class={subLine} onClick={copyUsername}>
                    {props.user.username}#{props.user.discriminator}
                    <Show when={pronouns()}> · {pronouns()}</Show>
                  </span>
                  <Show when={props.user.status?.text}>
                    <span class={statusText}>{props.user.status!.text}</span>
                  </Show>
                </div>

                <div
                  class={tileGrid}
                  style={{
                    "grid-template-columns": `repeat(${Math.max(tiles().length, 3)}, minmax(0, 1fr))`,
                  }}
                >
                  <For each={tiles()}>
                    {(tile) => (
                      <Show
                        when={tile.more}
                        fallback={
                          <button
                            type="button"
                            class={tileButton}
                            data-primary={tile.primary}
                            onClick={() => tile.onClick?.()}
                          >
                            <TileIcon>{tile.icon}</TileIcon>
                            {tile.label}
                          </button>
                        }
                      >
                        <button
                          type="button"
                          class={tileButton}
                          use:floating={{
                            contextMenu: () => (
                              <UserContextMenu
                                user={props.user}
                                member={props.member}
                                onClose={props.onClose}
                              />
                            ),
                            contextMenuHandler: "click",
                          }}
                        >
                          <svg
                            aria-hidden="true"
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <circle cx="5" cy="12" r="1.8" />
                            <circle cx="12" cy="12" r="1.8" />
                            <circle cx="19" cy="12" r="1.8" />
                          </svg>
                          {tile.label}
                        </button>
                      </Show>
                    )}
                  </For>
                </div>

                <Show when={userActivity(props.user)}>
                  {(activity) => <ActivityBlock activity={activity()} mobile />}
                </Show>

                <Show when={query.data?.content}>
                  <section class={card}>
                    <span class={cardTitle}>
                      <Trans>About me</Trans>
                    </span>
                    <div class={bio}>
                      <Markdown content={query.data!.content!} />
                    </div>
                  </section>
                </Show>

                <Show when={mutuals.data?.groups.length}>
                  <section class={card}>
                    <span class={cardTitle}>
                      <Trans>
                        Mutual servers · {mutuals.data!.groups.length}
                      </Trans>
                    </span>
                    <div class={mutualRow}>
                      <For each={mutuals.data!.groups}>
                        {(group) => (
                          <button
                            type="button"
                            class={mutualButton}
                            aria-label={group.name}
                            onClick={() => {
                              navigate(group.path);
                              props.onClose();
                            }}
                          >
                            <Avatar
                              size={36}
                              shape="rounded-square"
                              src={group.animatedIconURL}
                              fallback={group.name}
                            />
                          </button>
                        )}
                      </For>
                    </div>
                  </section>
                </Show>

                <Show when={mutuals.data?.users.length}>
                  <section class={card}>
                    <span class={cardTitle}>
                      <Trans>
                        Mutual friends · {mutuals.data!.users.length}
                      </Trans>
                    </span>
                    <div class={mutualRow}>
                      <For each={mutuals.data!.users}>
                        {(user) => (
                          <button
                            type="button"
                            class={mutualButton}
                            aria-label={user.displayName}
                            onClick={() => {
                              props.onClose();
                              openModal({ type: "user_profile", user });
                            }}
                          >
                            <Avatar
                              size={36}
                              src={user.animatedAvatarURL}
                              fallback={user.displayName}
                            />
                          </button>
                        )}
                      </For>
                    </div>
                  </section>
                </Show>

                <Show when={props.user.badges}>
                  <div class={badges}>
                    <Profile.Badges user={props.user} />
                  </div>
                </Show>

                {/* MobileProfile mockup: role chips and the join date */}
                <div class={chipRow}>
                  <Show when={hasRoles()}>
                    <ProfileRoleChips member={props.member} />
                  </Show>
                  <span class={since}>
                    <Show
                      when={props.member}
                      fallback={
                        <Trans>
                          in Stoyak since {shortDate(props.user.createdAt)}
                        </Trans>
                      }
                    >
                      <Trans>
                        on the server since {shortDate(props.member!.joinedAt)}
                      </Trans>
                    </Show>
                  </span>
                </div>
              </div>
            </div>
          </Motion.div>
        </Show>
      </Presence>
    </Portal>
  );
}

function TileIcon(props: { children: JSX.Element }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {props.children}
    </svg>
  );
}

const MESSAGE = "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z";
const PHONE =
  "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z";
const ADD_FRIEND =
  "M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM2 21a7 7 0 0 1 14 0M19 8v6M16 11h6";
const EDIT = "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z";

const scrim = css({
  position: "fixed",
  inset: 0,
  zIndex: "998",
  background: "rgba(from var(--md-sys-color-scrim) r g b / 0.32)",
});

const holder = css({
  position: "fixed",
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: "998",
  paddingInline: "var(--inset-left) var(--inset-right)",
  pointerEvents: "none",
});

const sheetBase = css({
  pointerEvents: "auto",
  maxHeight: "calc(100dvh - var(--inset-top) - 24px)",
  overflowY: "auto",
  overscrollBehavior: "contain",
  borderRadius: "20px 20px 0 0",
  fontSize: "15px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-high)",
  "--avatar-ring": "var(--md-sys-color-surface-container-high)",
});

const banner = css({
  position: "relative",
  height: "96px",
  backgroundSize: "cover",
  backgroundPosition: "center",
  touchAction: "none",
});

const grabber = css({
  position: "absolute",
  left: "50%",
  top: "8px",
  width: "40px",
  height: "4px",
  marginLeft: "-20px",
  borderRadius: "2px",
  background: "rgba(236, 237, 239, 0.5)",
});

const body = css({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  padding: "0 18px calc(28px + var(--inset-bottom))",
});

const avatarBox = css({
  position: "relative",
  marginTop: "-40px",
  width: "84px",
  height: "84px",
});

const nameBlock = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  minWidth: 0,
});

const displayName = css({
  fontSize: "22px",
  fontWeight: 700,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const subLine = css({
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface-variant)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const statusText = css({
  marginTop: "6px",
  fontSize: "14px",
  userSelect: "text",
  overflowWrap: "anywhere",
});

const tileGrid = css({
  display: "grid",
  gap: "8px",
});

const tileButton = css({
  height: "64px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "4px",
  padding: "0 4px",
  border: 0,
  borderRadius: "14px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "12px",
  lineHeight: 1.2,
  textAlign: "center",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  WebkitTapHighlightColor: "transparent",
  "&[data-primary=true]": {
    fontWeight: 600,
    color: "var(--md-sys-color-on-primary)",
    background: "var(--md-sys-color-primary)",
  },
});

/** MobileProfile mockup: 14px padding, 14px corners, #0e0f12 */
const card = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  padding: "14px",
  borderRadius: "14px",
  background: "var(--md-sys-color-surface-container-lowest)",
});

const cardTitle = css({
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-on-surface-variant)",
});

const bio = css({
  fontSize: "14px",
  lineHeight: 1.5,
  userSelect: "text",
});

const mutualRow = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "8px",
});

const mutualButton = css({
  display: "flex",
  padding: 0,
  border: 0,
  cursor: "pointer",
  background: "transparent",
});

const badges = css({
  "& > div": {
    height: "auto",
    aspectRatio: "auto",
    padding: "14px",
    borderRadius: "14px",
    background: "var(--md-sys-color-surface-container-lowest)",
  },
});

/** MobileProfile mockup: 28px chips, 8px corners, #1f2126, 13px */
const chipRow = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "6px",
  "& > div": { display: "contents" },
  "& > div > span": {
    height: "28px",
    padding: "0 10px",
    borderRadius: "8px",
    fontSize: "13px",
  },
});

const since = css({
  display: "flex",
  alignItems: "center",
  height: "28px",
  padding: "0 4px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});
