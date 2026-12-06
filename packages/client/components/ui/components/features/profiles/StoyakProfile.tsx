import {
  For,
  JSX,
  Show,
  createMemo,
  createResource,
  createSignal,
} from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { useNavigate } from "@solidjs/router";
import { PublicBot, ServerMember, User } from "@stoat/lib";
import { useQuery } from "@tanstack/solid-query";
import { css } from "styled-system/css";

import { UserContextMenu } from "@revolt/app";
import { useClient } from "@revolt/client";
import { timeLocale, useTime } from "@revolt/i18n";
import { useModals } from "@revolt/modal";
import { useVoice } from "@revolt/rtc";

import { Avatar, UserStatus } from "../../design";
import { Symbol } from "../../utils";
import { useAvatarTint } from "../../utils/avatarTint";

/**
 * zz: Stoyak profile pieces (card on click and full profile), as in the
 * Profile mockup: tinted banner, big avatar with a ring, name block,
 * dark sections with small caps headers
 */

/**
 * Short date like "8 нояб. 2026"
 */
export function useShortDate() {
  const dayjs = useTime();
  return (date: Date) =>
    dayjs(date).format(
      timeLocale()[1]
        .formats.L?.replace("DD", "D")
        .replace("MM", "MMM")
        .replaceAll("/", " ")
        .replaceAll("-", " ")
        // "DD.MM.YYYY" locales (ru, de) - MMM already ends with "."
        .replaceAll(".", " "),
    );
}

/**
 * Banner + avatar + name block
 */
export function ProfileHero(props: {
  user: User;
  member?: ServerMember;
  bannerUrl?: string;
  full?: boolean;
  onClickBanner?: () => void;
  onClickAvatar?: () => void;
  actions: JSX.Element;
}) {
  const { t } = useLingui();
  const tint = useAvatarTint(
    () => props.user.avatarURL,
    () => props.user.id,
  );
  const [copied, setCopied] = createSignal(false);

  const name = () => props.member?.displayName ?? props.user.displayName;
  const pronouns = () => props.member?.pronouns ?? props.user.pronouns;
  const avatarSize = () => (props.full ? 98 : 66);

  function copyUsername() {
    navigator.clipboard.writeText(
      `${props.user.username}#${props.user.discriminator}`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <div
        class={banner}
        data-full={props.full}
        data-link={!!props.onClickBanner}
        style={{
          "background-color": tint(),
          "background-image": props.bannerUrl
            ? `url('${props.bannerUrl}')`
            : undefined,
        }}
        onClick={() => props.onClickBanner?.()}
      />
      <div class={heroRow} data-full={props.full}>
        <span class={ring} data-full={props.full}>
          <Avatar
            size={avatarSize()}
            src={props.user.animatedAvatarURL}
            fallback={props.user.username}
            holepunch="bottom-right"
            overlay={<UserStatus.Graphic status={props.user.presence} />}
            interactive={!!props.onClickAvatar && !!props.user.avatar}
            onClick={() => props.onClickAvatar?.()}
          />
        </span>
        <div class={heroMain} data-full={props.full}>
          <Show when={props.full}>
            <NameBlock
              name={name()}
              full
              username={props.user.username}
              discriminator={props.user.discriminator}
              pronouns={pronouns()}
              status={props.user.status?.text ?? undefined}
              copied={copied()}
              onCopy={copyUsername}
              copyHint={copied() ? t`Copied!` : t`Click to copy username`}
            />
          </Show>
          <div class={heroActions}>{props.actions}</div>
        </div>
      </div>
      <Show when={!props.full}>
        <NameBlock
          name={name()}
          username={props.user.username}
          discriminator={props.user.discriminator}
          pronouns={pronouns()}
          status={props.user.status?.text ?? undefined}
          copied={copied()}
          onCopy={copyUsername}
          copyHint={copied() ? t`Copied!` : t`Click to copy username`}
        />
      </Show>
    </>
  );
}

function NameBlock(props: {
  name: string;
  username: string;
  discriminator: string;
  pronouns?: string;
  status?: string;
  full?: boolean;
  copied: boolean;
  copyHint: string;
  onCopy: () => void;
}) {
  return (
    <div class={nameBlock} data-full={props.full}>
      <span class={displayName} data-full={props.full}>
        {props.name}
      </span>
      <span class={subLine}>
        <span
          class={usernameText}
          use:floating={{
            tooltip: {
              placement: "top",
              content: () => <>{props.copyHint}</>,
              aria: props.copyHint,
            },
          }}
          onClick={(e) => {
            e.stopPropagation();
            props.onCopy();
          }}
        >
          {props.username}#{props.discriminator}
        </span>
        <Show when={props.pronouns}> · {props.pronouns}</Show>
      </span>
      <Show when={props.status}>
        <span class={statusText}>{props.status}</span>
      </Show>
    </div>
  );
}

/**
 * Whether we may edit this profile (own one, or a member we moderate)
 */
function canEdit(user: User, member?: ServerMember) {
  return member
    ? user.self
      ? member.server!.havePermission("ChangeNickname") ||
        member.server!.havePermission("ChangeAvatar")
      : (member.server!.havePermission("ManageNicknames") ||
          member.server!.havePermission("RemoveAvatars")) &&
        member.inferiorTo(member.server!.member!)
    : user.self;
}

/**
 * Square icon buttons: friend request, add bot, edit, more
 */
export function ProfileIconActions(props: {
  user: User;
  member?: ServerMember;
  onClose: () => void;
  big?: boolean;
  friend?: boolean;
}) {
  const { t } = useLingui();
  const client = useClient();
  const { openModal } = useModals();

  const [publicBot] = createResource(
    () => props.user.bot && props.user.id,
    (id) =>
      client()
        .bots.fetchPublic(id)
        .then((b) => (b instanceof PublicBot ? b : new PublicBot(client(), b)))
        .catch(() => {}),
  );

  function openEdit() {
    openModal(
      props.member
        ? { type: "server_identity", member: props.member }
        : { type: "settings", config: "user" },
    );
    if (!props.member) props.onClose();
  }

  const IconAction = (p: {
    label: string;
    icon: string;
    onClick: () => void;
    tone?: "primary";
  }) => (
    <button
      type="button"
      class={squareButton}
      data-big={props.big}
      data-tone={p.tone}
      aria-label={p.label}
      use:floating={{ tooltip: { placement: "top", content: p.label } }}
      onClick={(e) => {
        e.stopPropagation();
        p.onClick();
      }}
    >
      <Symbol size={props.big ? 20 : 18}>{p.icon}</Symbol>
    </button>
  );

  return (
    <>
      <Show when={props.friend}>
        <Show when={props.user.relationship === "None" && !props.user.bot}>
          <IconAction
            label={t`Add Friend`}
            icon="person_add"
            onClick={() => props.user.addFriend()}
          />
        </Show>
        <Show when={props.user.relationship === "Incoming"}>
          <IconAction
            label={t`Accept friend request`}
            icon="how_to_reg"
            tone="primary"
            onClick={() => props.user.addFriend()}
          />
          <IconAction
            label={t`Decline`}
            icon="person_remove"
            onClick={() => props.user.removeFriend()}
          />
        </Show>
        <Show when={props.user.relationship === "Outgoing"}>
          <IconAction
            label={t`Cancel friend request`}
            icon="person_cancel"
            onClick={() => props.user.removeFriend()}
          />
        </Show>
      </Show>
      <Show when={publicBot()}>
        <IconAction
          label={t`Add Bot`}
          icon="add"
          onClick={() => openModal({ type: "add_bot", invite: publicBot()! })}
        />
      </Show>
      <Show when={canEdit(props.user, props.member)}>
        <IconAction label={t`Edit`} icon="edit" onClick={openEdit} />
      </Show>
      <button
        type="button"
        class={squareButton}
        data-big={props.big}
        aria-label={t`More`}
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
        <Symbol size={props.big ? 20 : 18}>more_horiz</Symbol>
      </button>
    </>
  );
}

/**
 * Write / call buttons of the full profile
 */
export function ProfileMainActions(props: { user: User; onClose: () => void }) {
  const navigate = useNavigate();
  const voice = useVoice();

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

  return (
    <Show when={!props.user.self}>
      <button type="button" class={primaryButton} onClick={openDm}>
        <Trans>Send a message</Trans>
      </button>
      <Show when={!props.user.bot}>
        <button type="button" class={secondaryButton} onClick={call}>
          <Trans>Call</Trans>
        </button>
      </Show>
    </Show>
  );
}

/**
 * Dark section with a small caps header
 */
export function ProfileSection(props: {
  title: JSX.Element;
  wide?: boolean;
  children: JSX.Element;
}) {
  return (
    <section class={section} data-wide={props.wide}>
      <span class={sectionTitle}>{props.title}</span>
      {props.children}
    </section>
  );
}

/**
 * Role chips with colour dots, highest role first
 */
export function ProfileRoleChips(props: { member?: ServerMember }) {
  const roles = createMemo(() =>
    props.member
      ? props.member.orderedRoles
          .filter((r) =>
            props.member?.server ? props.member.server.roles.has(r.id) : true,
          )
          .toReversed()
      : [],
  );

  return (
    <Show when={roles().length}>
      <div class={chips}>
        <For each={roles()}>
          {(role) => (
            <span class={chip}>
              <span
                class={dot}
                style={{
                  background:
                    role.colour ?? "var(--md-sys-color-outline-variant)",
                }}
              />
              {role.name}
            </span>
          )}
        </For>
      </div>
    </Show>
  );
}

/**
 * "Write @name" box of the card: Enter opens the DM and sends the text
 */
export function ProfileQuickMessage(props: {
  user: User;
  name: string;
  onClose: () => void;
}) {
  const { t } = useLingui();
  const navigate = useNavigate();
  const [busy, setBusy] = createSignal(false);

  async function send(input: HTMLInputElement) {
    const content = input.value.trim();
    if (!content || busy()) return;
    setBusy(true);
    try {
      const channel = await props.user.openDM();
      await channel.sendMessage({ content });
      navigate(channel.path);
      props.onClose();
    } catch {
      setBusy(false);
    }
  }

  return (
    <Show when={!props.user.self}>
      <input
        class={quickInput}
        placeholder={t`Message @${props.name}`}
        aria-label={t`Message @${props.name}`}
        disabled={busy()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            send(e.currentTarget);
          }
        }}
      />
    </Show>
  );
}

/**
 * Mutual servers / groups and friends, shared by the tabs of the full profile
 */
export function useMutuals(user: () => User) {
  const client = useClient();
  return useQuery(() => ({
    queryKey: ["mutual", user().id],
    queryFn: async () => {
      if (user().self || user().bot) return { users: [], groups: [] };

      const clnt = client();
      const { users, servers } = await user().fetchMutual();

      return {
        users: users.map((id) => clnt.users.get(id)!).filter((u) => u),
        groups: [
          ...servers.map((id) => clnt.servers.get(id)!).filter((s) => s),
          ...clnt.channels.filter(
            (channel) =>
              channel.type === "Group" && channel.recipientIds.has(user().id),
          ),
        ],
      };
    },
  }));
}

const banner = css({
  height: "88px",
  flexShrink: 0,
  backgroundSize: "cover",
  backgroundPosition: "center",
  "&[data-full=true]": { height: "132px" },
  "&[data-link=true]": { cursor: "pointer" },
});

const heroRow = css({
  display: "flex",
  alignItems: "flex-end",
  gap: "16px",
  padding: "0 16px",
  marginTop: "-38px",
  "&[data-full=true]": { padding: "0 28px", marginTop: "-40px" },
});

const ring = css({
  flexShrink: 0,
  display: "block",
  padding: "5px",
  borderRadius: "50%",
  background: "var(--md-sys-color-surface-container-high)",
  "&[data-full=true]": { padding: "7px" },
  "& > svg": { display: "block" },
});

// name and buttons share one top line (full profile), sitting low next to
// the avatar
const heroMain = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  paddingBottom: "4px",
  "&[data-full=true]": { paddingBottom: "8px" },
});

const heroActions = css({
  marginLeft: "auto",
  display: "flex",
  gap: "6px",
  "& > *": { flexShrink: 0 },
});

const nameBlock = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  minWidth: 0,
  padding: "10px 16px 0",
  "&[data-full=true]": { padding: 0, flexGrow: 1 },
});

const displayName = css({
  fontSize: "20px",
  fontWeight: 700,
  lineHeight: 1.25,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  // tight line so the letters line up with the top of the buttons
  "&[data-full=true]": { fontSize: "24px", lineHeight: 1, marginTop: "-3px" },
});

const subLine = css({
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const usernameText = css({
  cursor: "pointer",
  "&:hover": { color: "var(--md-sys-color-on-surface)" },
});

const statusText = css({
  marginTop: "6px",
  fontSize: "13px",
  userSelect: "text",
  overflowWrap: "anywhere",
});

const baseButton = {
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "14px",
} as const;

const squareButton = css({
  ...baseButton,
  width: "34px",
  height: "34px",
  display: "grid",
  placeItems: "center",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "var(--md-sys-color-surface-container-highest)",
  "&:hover": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-bright)",
  },
  "&[data-big=true]": { width: "40px", height: "40px" },
  "&[data-tone=primary]": {
    color: "var(--md-sys-color-on-primary)",
    background: "var(--md-sys-color-primary)",
  },
});

const primaryButton = css({
  ...baseButton,
  height: "40px",
  paddingInline: "16px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-primary)",
  background: "var(--md-sys-color-primary)",
  "&:hover": { background: "var(--md-sys-color-primary-fixed)" },
});

const secondaryButton = css({
  ...baseButton,
  height: "40px",
  paddingInline: "16px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  "&:hover": { background: "var(--md-sys-color-surface-bright)" },
});

const section = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  minWidth: 0,
  padding: "16px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container-lowest)",
  "&[data-wide=true]": { gridColumn: "1 / -1" },
});

export const sectionTitle = css({
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-on-surface-variant)",
});

const chips = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "6px",
});

const chip = css({
  display: "flex",
  alignItems: "center",
  gap: "6px",
  height: "24px",
  paddingInline: "8px",
  borderRadius: "6px",
  fontSize: "12px",
  background: "var(--md-sys-color-surface-container)",
});

const dot = css({
  width: "8px",
  height: "8px",
  borderRadius: "50%",
  flexShrink: 0,
});

const quickInput = css({
  height: "40px",
  paddingInline: "12px",
  borderRadius: "10px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  outline: 0,
  fontFamily: "inherit",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-lowest)",
  "&:focus": { borderColor: "var(--md-sys-color-primary)" },
  "&::placeholder": { color: "var(--md-sys-color-outline)" },
});
