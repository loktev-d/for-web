import { For, JSX, Show, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useClient, useClientLifecycle, useUser } from "@revolt/client";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { useNavigate } from "@revolt/routing";
import { useState } from "@revolt/state";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";
import { useAvatarTint } from "@revolt/ui/components/utils/avatarTint";

import { UserMenu } from "../servers/UserMenu";

import { ICON, LineIcon } from "./icons";
import { headerButton, mobileHeader, mobileTitle, screen } from "./styles";

/**
 * zz: "You" tab of the phone layout: own profile card (as the
 * MobileProfile sheet), status, and the settings list in the grouped style
 * of the MobileSettings mockup; each row opens that settings page
 */
export function MobileYou() {
  const { t } = useLingui();
  const user = useUser();
  const state = useState();
  const client = useClient();
  const navigate = useNavigate();
  const { openModal } = useModals();
  const { logout } = useClientLifecycle();
  const { limits } = useInstance();

  const tint = useAvatarTint(
    () => user()?.avatarURL,
    () => user()?.id ?? "",
  );

  const [anchor, setAnchor] = createSignal<HTMLButtonElement>();

  const presenceLabel = () => {
    switch (user()?.presence) {
      case "Online":
        return t`Online`;
      case "Idle":
        return t`Idle`;
      case "Focus":
        return t`Focus`;
      case "Busy":
        return t`Do Not Disturb`;
      default:
        return t`Invisible`;
    }
  };

  const openSettings = (page?: string) =>
    openModal({
      type: "settings",
      config: "user",
      context: page ? { page } : undefined,
    });

  function openSavedNotes() {
    const existing = [...client().channels.values()].find(
      (channel) => channel.type === "SavedMessages",
    );
    const go = (path: string) => {
      navigate(path);
      state.appDrawer()?.setShown(true);
    };
    if (existing) go(existing.path);
    else
      client()
        .user!.openDM()
        .then((channel) => go(channel.path));
  }

  const groups = (): {
    title: JSX.Element;
    rows: {
      label: JSX.Element;
      onClick: () => void;
      danger?: boolean;
      hidden?: boolean;
    }[];
  }[] => [
    {
      title: <Trans>Account</Trans>,
      rows: [
        {
          label: <Trans>Profile</Trans>,
          onClick: () => openSettings("profile"),
        },
        {
          label: <Trans>Sign-in & Security</Trans>,
          onClick: () => openSettings("account"),
        },
        {
          label: <Trans>Devices</Trans>,
          onClick: () => openSettings("sessions"),
        },
        { label: <Trans>My Bots</Trans>, onClick: () => openSettings("bots") },
      ],
    },
    {
      title: <Trans>App</Trans>,
      rows: [
        {
          label: limits().video ? (
            <Trans>Voice & Video</Trans>
          ) : (
            <Trans>Voice</Trans>
          ),
          onClick: () => openSettings("voice"),
        },
        {
          label: <Trans>Notifications</Trans>,
          onClick: () => openSettings("notifications"),
        },
        {
          label: <Trans>Appearance</Trans>,
          onClick: () => openSettings("appearance"),
        },
        {
          label: <Trans>Language</Trans>,
          onClick: () => openSettings("language"),
        },
        {
          label: <Trans>Advanced</Trans>,
          onClick: () => openSettings("advanced"),
        },
      ],
    },
    {
      title: <Trans>Other</Trans>,
      rows: [
        { label: <Trans>Saved Notes</Trans>, onClick: openSavedNotes },
        {
          label: <Trans>Switch Accounts</Trans>,
          onClick: () => openModal({ type: "swap_user" }),
          hidden: !state.auth.hasMultiSession(),
        },
        { label: <Trans>Log Out</Trans>, onClick: logout, danger: true },
      ],
    },
  ];

  return (
    <div class={screen}>
      <header class={mobileHeader}>
        <h1 class={mobileTitle}>
          <Trans>You</Trans>
        </h1>
        <button
          type="button"
          class={headerButton}
          aria-label={t`Settings`}
          onClick={() => openSettings()}
        >
          <LineIcon>
            <path d={ICON.settings} />
          </LineIcon>
        </button>
      </header>

      <div use:invisibleScrollable={{ class: body }}>
        <Show when={user()}>
          {(me) => (
            <section class={card}>
              <div class={banner} style={{ "background-color": tint() }} />
              <div class={cardBody}>
                {/* MobileProfile mockup: 84px avatar with a 6px ring, dot 16 + 4 at 3px */}
                <div class={avatarBox}>
                  <PresenceAvatar
                    size={72}
                    ring={6}
                    src={me().animatedAvatarURL}
                    fallback={me().username}
                    presence={me().presence}
                    dot={16}
                    dotBorder={4}
                    dotOffset={3}
                  />
                </div>
                <div class={nameBlock}>
                  <span class={displayName}>{me().displayName}</span>
                  <span class={subLine}>
                    {me().username}#{me().discriminator}
                    <Show when={me().pronouns}> · {me().pronouns}</Show>
                  </span>
                  <Show when={me().status?.text}>
                    <span class={statusText}>{me().status!.text}</span>
                  </Show>
                </div>
                <div class={actions}>
                  <button
                    ref={setAnchor}
                    type="button"
                    class={actionButton}
                    data-tone="primary"
                  >
                    <span
                      class={presenceDot}
                      style={{
                        background: `var(--brand-presence-${(me().presence ?? "Invisible").toLowerCase()})`,
                      }}
                    />
                    {presenceLabel()}
                  </button>
                  <button
                    type="button"
                    class={actionButton}
                    onClick={() => openSettings("profile")}
                  >
                    <LineIcon>
                      <path d={ICON.edit} />
                    </LineIcon>
                    <Trans>Edit profile</Trans>
                  </button>
                </div>
                <UserMenu anchor={anchor} placement="bottom-start" />
              </div>
            </section>
          )}
        </Show>

        <For each={groups()}>
          {(group) => (
            <section class={settingsGroup}>
              <h2 class={groupTitle}>{group.title}</h2>
              <div class={groupCard}>
                <For each={group.rows.filter((r) => !r.hidden)}>
                  {(entry) => (
                    <button
                      type="button"
                      class={settingsRow}
                      data-danger={entry.danger}
                      onClick={() => entry.onClick()}
                    >
                      <span class={rowLabel}>{entry.label}</span>
                      <Show when={!entry.danger}>
                        <LineIcon
                          size={18}
                          stroke="var(--md-sys-color-outline)"
                        >
                          <path d={ICON.chevron} />
                        </LineIcon>
                      </Show>
                    </button>
                  )}
                </For>
              </div>
            </section>
          )}
        </For>
      </div>
    </div>
  );
}

const body = css({
  flexGrow: 1,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  // MobileSettings mockup: 8px 16px 24px, 22px between groups
  gap: "22px",
  padding: "8px 16px 24px",
});

const card = css({
  flexShrink: 0,
  borderRadius: "14px",
  overflow: "hidden",
  background: "var(--md-sys-color-surface-container-high)",
  "--avatar-ring": "var(--md-sys-color-surface-container-high)",
});

const banner = css({
  height: "96px",
});

const cardBody = css({
  display: "flex",
  flexDirection: "column",
  gap: "16px",
  padding: "0 18px 18px",
});

const avatarBox = css({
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
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const subLine = css({
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface-variant)",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const statusText = css({
  marginTop: "6px",
  fontSize: "14px",
  overflowWrap: "anywhere",
});

const actions = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "8px",
});

/** MobileProfile mockup: 64px tiles, 14px corners, 12px labels */
export const actionButton = css({
  height: "64px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "4px",
  padding: "0 6px",
  border: 0,
  borderRadius: "14px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  WebkitTapHighlightColor: "transparent",
  "&[data-tone=primary]": {
    fontWeight: 600,
    color: "var(--md-sys-color-on-primary)",
    background: "var(--md-sys-color-primary)",
  },
});

const presenceDot = css({
  width: "14px",
  height: "14px",
  margin: "3px",
  borderRadius: "50%",
  boxShadow: "0 0 0 2px var(--md-sys-color-on-primary)",
});

const settingsGroup = css({
  flexShrink: 0,
  display: "flex",
  flexDirection: "column",
  gap: "8px",
});

const groupTitle = css({
  margin: "0 4px",
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-on-surface-variant)",
});

const groupCard = css({
  borderRadius: "14px",
  overflow: "hidden",
  background: "var(--md-sys-color-surface-container-high)",
});

const settingsRow = css({
  width: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "12px",
  minHeight: "52px",
  padding: "0 14px",
  border: 0,
  borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: "15px",
  color: "var(--md-sys-color-on-surface)",
  background: "transparent",
  WebkitTapHighlightColor: "transparent",
  "&:last-child": { borderBottom: 0 },
  "&:active": { background: "var(--md-sys-color-surface-container)" },
  "&[data-danger=true]": { color: "var(--md-sys-color-error)" },
});

const rowLabel = css({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
