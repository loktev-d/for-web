import { For, Show, createMemo } from "solid-js";

import { useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useNavigate, useParams } from "@revolt/routing";
import { useState } from "@revolt/state";

import { ICON, LineIcon } from "./icons";
import { MobileTab, mobileLastServer, mobileTab, setMobileTab } from "./state";

/**
 * zz: bottom tab bar of the phone layout (MobileHome / MobileChannels
 * mockups): servers, messages, mentions, you
 */
export function MobileTabBar() {
  const { t } = useLingui();
  const state = useState();
  const client = useClient();
  const navigate = useNavigate();
  const params = useParams<{ server?: string }>();

  /** unread conversations and friend requests */
  const messagesBadge = createMemo(
    () =>
      state.ordering
        .orderedConversations(client())
        .filter(
          (channel) =>
            channel.unread && !state.notifications.isChannelMuted(channel),
        ).length +
      client().users.filter((user) => user.relationship === "Incoming").length,
  );

  /** mentions anywhere, except muted channels */
  const mentionsBadge = createMemo(() =>
    client()
      .channels.toList()
      .reduce(
        (count, channel) =>
          count +
          (state.notifications.isChannelMuted(channel)
            ? 0
            : (channel.mentions?.size ?? 0)),
        0,
      ),
  );

  function open(tab: MobileTab) {
    setMobileTab(tab);

    if (tab === "servers" && !params.server) {
      const servers = state.ordering.orderedServers(client());
      const last = mobileLastServer();
      const server =
        (last && client().servers.get(last)) || servers[0] || undefined;
      if (server) navigate(state.layout.getLastActiveServerPath(server.id));
    } else if (tab === "home" && params.server) {
      navigate("/app");
    }
  }

  const tabs = () => [
    { id: "servers" as const, label: t`Servers`, icon: ICON.servers, badge: 0 },
    {
      id: "home" as const,
      label: t`Messages`,
      icon: ICON.messages,
      badge: messagesBadge(),
    },
    {
      id: "mentions" as const,
      label: t`Mentions`,
      icon: ICON.mentions,
      badge: mentionsBadge(),
    },
    { id: "you" as const, label: t`You`, icon: ICON.you, badge: 0 },
  ];

  return (
    <nav class={bar} aria-label={t`Sections`}>
      <For each={tabs()}>
        {(tab) => (
          <button
            type="button"
            class={item}
            aria-current={mobileTab() === tab.id ? "page" : undefined}
            onClick={() => open(tab.id)}
          >
            <span class={pill}>
              <LineIcon>
                <path d={tab.icon} />
              </LineIcon>
            </span>
            {tab.label}
            <Show when={tab.badge}>
              <span class={badge}>{tab.badge > 99 ? "99+" : tab.badge}</span>
            </Show>
          </button>
        )}
      </For>
    </nav>
  );
}

const bar = css({
  height: "64px",
  flexShrink: 0,
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  paddingBottom: "8px",
  background: "var(--md-sys-color-surface-container-lowest)",
  // paint the home indicator area under the bar in the same colour
  boxShadow:
    "0 var(--inset-bottom) 0 0 var(--md-sys-color-surface-container-lowest)",
  userSelect: "none",
});

const item = css({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "3px",
  padding: 0,
  border: 0,
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "11px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  WebkitTapHighlightColor: "transparent",
  "&[aria-current=page]": {
    color: "var(--md-sys-color-on-surface)",
    "& > span:first-child": { background: "#2a2416" },
  },
});

const pill = css({
  width: "48px",
  height: "28px",
  borderRadius: "14px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
});

const badge = css({
  position: "absolute",
  top: "4px",
  left: "54%",
  minWidth: "16px",
  height: "16px",
  padding: "0 4px",
  boxSizing: "border-box",
  borderRadius: "8px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "10px",
  fontWeight: 600,
  color: "#fff",
  background: "var(--md-sys-color-error)",
});
