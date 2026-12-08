import { createMemo, For, Match, Show, Switch } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { VirtualContainer } from "@minht11/solid-virtual-container";
import { Channel, ServerMember, User } from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { floatingUserMenus } from "@revolt/app/menus/UserContextMenu";
import { useClient } from "@revolt/client";
import { useDevice } from "@revolt/common";
import { createIsTimedOut } from "@revolt/common/lib/createIsTimedOut";
import { TextWithEmoji } from "@revolt/markdown";
import { userInformation } from "@revolt/markdown/users";
import { Deferred, Symbol, Tooltip, Username } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";
import {
  ActivityLine,
  userActivity,
} from "@revolt/ui/components/features/profiles/Activity";

interface Props {
  /**
   * Channel
   */
  channel: Channel;

  /**
   * Scroll target element
   */
  scrollTargetElement: HTMLDivElement;

  /**
   * Whether the server is very large and should not display all member information
   */
  isLargeServer?: boolean;
}

/**
 * Member Sidebar
 */
export function MemberSidebar(props: Props) {
  return (
    <Switch>
      <Match when={props.channel.type === "Group"}>
        <GroupMemberSidebar
          channel={props.channel}
          scrollTargetElement={props.scrollTargetElement}
        />
      </Match>
      <Match when={props.channel.type === "TextChannel"}>
        <ServerMemberSidebar
          channel={props.channel}
          scrollTargetElement={props.scrollTargetElement}
          isLargeServer={props.isLargeServer}
        />
      </Match>
    </Switch>
  );
}

/**
 * Server Member Sidebar
 */
export function ServerMemberSidebar(props: Props) {
  const client = useClient();
  const { t } = useLingui();
  const { layout } = useDevice();

  type MemberRoleElement =
    | { t: 0; name: string; count: number; icon?: string | null }
    | { t: 1; member: ServerMember; icon?: never; isOnline: boolean };

  const elements = createMemo(() => {
    const hoistedRoles = props.channel.server!.orderedRoles.filter(
      (role) => role.hoist,
    );

    const restricted = props.channel.potentiallyRestrictedChannel;
    const byRole: Map<string, { member: ServerMember; displayName: string }[]> =
      new Map();
    byRole.set("default", []);
    byRole.set("offline", []);
    hoistedRoles.forEach((role) => byRole.set(role.id, []));

    for (const member of client().serverMembers.values()) {
      if (member.id.server !== props.channel.serverId) {
        continue;
      }
      // If the channel is restricted, check for permission
      if (restricted && !member.hasPermission(props.channel, "ViewChannel")) {
        continue;
      }

      // Only hit the store once to reduce watchers.
      // If you need to access anything on the member in a loop define a const here.
      const memberRoles = member.roles;
      const memberName = member.nickname ?? member.user?.displayName ?? "";

      if (!member.user?.online) {
        byRole.get("offline")!.push({
          member,
          displayName: memberName,
        });
        continue;
      }

      if (memberRoles.length) {
        let assigned;
        for (const hoistedRole of hoistedRoles) {
          if (memberRoles.includes(hoistedRole.id)) {
            byRole.get(hoistedRole.id)!.push({
              member,
              displayName: memberName,
            });
            assigned = true;
            break;
          }
        }

        if (assigned) continue;
      }

      byRole.get("default")!.push({
        member,
        displayName: memberName,
      });
    }

    const roles: { id: string; name: string; icon?: string }[] = [];

    const elements: MemberRoleElement[] = [];

    for (const role of hoistedRoles) {
      roles.push({
        id: role.id,
        name: role.name,
        icon: role.icon?.previewUrl,
      });
    }
    roles.push({ id: "default", name: t`Online` });
    roles.push({ id: "offline", name: t`Offline` });

    for (const role of roles) {
      const roleMembers = byRole
        .get(role.id)!
        .sort((a, b) => a.displayName?.localeCompare(b.displayName) || 0);

      if (!roleMembers?.length) {
        continue;
      }

      elements.push({
        t: 0,
        name: role.name,
        icon: role.icon,
        count: roleMembers.length,
      });

      for (const member of roleMembers) {
        elements.push({
          t: 1,
          member: member.member,
          isOnline: role.id !== "offline",
        });
      }
    }

    return elements;
  });

  const Category = (p: { item: MemberRoleElement; first: boolean }) => (
    <CategoryTitle first={p.first}>
      <Show when={p.item.icon}>
        <RoleIcon src={p.item.icon!} alt="" />
      </Show>
      <span>{(p.item as { name: string }).name}</span>
      <span>
        {" — "}
        {(p.item as { count: number }).count}
      </span>
    </CategoryTitle>
  );

  return (
    <Container>
      <Deferred>
        {/* zz: small servers get a plain list so headers and rows keep the
            mockup spacing; big ones keep the fixed-height virtual list */}
        <Show
          when={elements().length > PLAIN_LIST_LIMIT}
          fallback={
            <For each={elements()}>
              {(item, index) =>
                item.t === 1 ? (
                  <Member member={item.member} />
                ) : (
                  <Category item={item} first={index() === 0} />
                )
              }
            </For>
          }
        >
          <VirtualContainer
            items={elements()}
            scrollTarget={props.scrollTargetElement}
            // zz: rows are 52px on a phone
            itemSize={{ height: layout() === "phone" ? 52 : 46 }}
          >
            {(item) => (
              <div style={{ ...item.style, width: "100%" }}>
                {item.item.t === 1 ? (
                  <Member member={item.item.member} />
                ) : (
                  <Category item={item.item} first={false} />
                )}
              </div>
            )}
          </VirtualContainer>
        </Show>
      </Deferred>
    </Container>
  );
}

/**
 * Above this many rows the member list is virtualised
 */
const PLAIN_LIST_LIMIT = 300;

/**
 * Group Member Sidebar
 */
export function GroupMemberSidebar(props: Props) {
  return (
    <Container>
      <CategoryTitle first>
        <Trans>Members</Trans>
        <span> — {props.channel.recipientIds.size}</span>
      </CategoryTitle>

      <For
        each={props.channel.recipients.toSorted((a, b) =>
          a.displayName.localeCompare(b.displayName),
        )}
      >
        {(user) => <Member user={user} group={props.channel} />}
      </For>
    </Container>
  );
}

/**
 * Container styles
 */
const Container = styled("div", {
  base: {
    // Main mockup: 248px column, 16px 8px padding, 2px between rows
    width: "var(--layout-width-channel-sidebar)",
    padding: "16px 8px",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    // zz: full screen on a phone
    _phone: { width: "100%", padding: "8px 8px 16px" },
  },
});

/**
 * Category Title
 */
const CategoryTitle = styled("div", {
  base: {
    padding: "16px 8px 6px",
    display: "flex",
    alignItems: "center",
    whiteSpace: "pre",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--md-sys-color-outline)",
  },
  variants: {
    first: {
      true: { paddingTop: 0 },
    },
  },
});

const RoleIcon = styled("img", {
  base: {
    width: "16px",
    height: "16px",
    borderRadius: "var(--borderRadius-sm)",
    objectFit: "cover",
    marginRight: "6px",
  },
});

function Member(props: {
  user?: User;
  member?: ServerMember;
  group?: Channel;
}) {
  const { t } = useLingui();

  /**
   * Create user information
   */
  const user = () =>
    userInformation((props.user ?? props.member?.user)!, props.member);

  const timedOut = createIsTimedOut(() => props.member?.timeout);

  const moderationPerms = createMemo(() =>
    props.member?.server?.member?.hasPermission(
      props.member!.server! ?? props.group!,
      "TimeoutMembers",
    ),
  );

  const status = () =>
    (props.user ?? props.member?.user)?.statusMessage((s) =>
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

  const target = () => (props.user ?? props.member?.user)!;
  const online = () => !!target()?.online;

  return (
    <div
      class={row}
      data-offline={!online()}
      use:floating={floatingUserMenus(
        target(),
        props.member,
        target()?.bot,
        undefined,
        props.group,
      )}
    >
      {/* Main mockup: 34px avatar, dot 10 + 3px border at -2px */}
      <span style={{ opacity: timedOut() && moderationPerms() ? 0.5 : 1 }}>
        <PresenceAvatar
          src={user().avatar}
          fallback={user().username}
          size={34}
          presence={online() ? target()?.presence : undefined}
          dot={10}
          dotBorder={3}
          dotOffset={-2}
        />
      </span>
      <div class={rowText}>
        <span class={rowName}>
          <Username username={user().username} colour={user().colour!} />
          <Show when={timedOut() && moderationPerms()}>
            <Tooltip
              content={t`Timed out until ${props.member!.timeout!.toLocaleString()}`}
              placement="top"
            >
              <Symbol size={14}>timer_off</Symbol>
            </Tooltip>
          </Show>
        </span>
        <Show when={userActivity(target())}>
          {(activity) => (
            <span class={rowSub}>
              <ActivityLine activity={activity()} />
            </span>
          )}
        </Show>
        <Show when={!userActivity(target()) && online() && status()}>
          <Tooltip
            content={() => <TextWithEmoji content={status()!} />}
            placement="top-start"
            aria={status()!}
          >
            <span class={rowSub}>
              <TextWithEmoji content={status()!} />
            </span>
          </Tooltip>
        </Show>
      </div>
    </div>
  );
}

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  flexShrink: 0,
  height: "46px",
  boxSizing: "border-box",
  padding: "6px 8px",
  borderRadius: "8px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface)",
  "--avatar-ring": "var(--md-sys-color-surface-container-low)",
  "&:hover": {
    background: "var(--md-sys-color-surface-container)",
    "--avatar-ring": "var(--md-sys-color-surface-container)",
  },
  "&[data-offline=true]": { opacity: 0.5 },
  // zz: touch-sized rows on a phone
  _phone: { height: "52px", paddingInline: "12px", gap: "12px" },
});

const rowText = css({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
});

const rowName = css({
  display: "flex",
  alignItems: "center",
  gap: "4px",
  minWidth: 0,
  fontSize: "14px",
  fontWeight: 600,
  // Username sets its own 500
  "& *": { fontWeight: "inherit" },
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const rowSub = css({
  display: "block",
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});
