import { useQuery } from "@tanstack/solid-query";
import { For, Match, Show, Switch, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { useNavigate } from "@solidjs/router";
import { css } from "styled-system/css";

import { useDevice } from "@revolt/common";
import { Markdown } from "@revolt/markdown";
import { Avatar, Dialog, DialogProps, Profile } from "@revolt/ui";
import {
  ActivityBlock,
  userActivity,
} from "@revolt/ui/components/features/profiles/Activity";
import {
  ProfileHero,
  ProfileIconActions,
  ProfileMainActions,
  ProfileRoleChips,
  ProfileSection,
  useMutuals,
  useShortDate,
} from "@revolt/ui/components/features/profiles/StoyakProfile";

import { useModals } from "..";
import { Modals } from "../types";

import { MobileProfileSheet } from "./MobileProfileSheet";

/**
 * zz: phones get the MobileProfile bottom sheet, everything else the
 * full profile dialog
 */
export function UserProfileModal(
  props: DialogProps & Modals & { type: "user_profile" },
) {
  const { layout } = useDevice();
  return (
    <Show
      when={layout() === "phone"}
      fallback={<UserProfileDialog {...props} />}
    >
      <MobileProfileSheet {...props} />
    </Show>
  );
}

/**
 * zz: full profile as in the Stoyak Profile mockup: banner, big avatar,
 * write / call, tabs for overview and mutuals
 */
function UserProfileDialog(
  props: DialogProps & Modals & { type: "user_profile" },
) {
  const { t } = useLingui();
  const { openModal } = useModals();
  const navigate = useNavigate();
  const shortDate = useShortDate();

  const query = useQuery(() => ({
    queryKey: ["profile", props.user.id],
    queryFn: () => props.user.fetchProfile(),
  }));
  const mutuals = useMutuals(() => props.user);

  const [tab, setTab] = createSignal<"overview" | "servers" | "friends">(
    "overview",
  );

  const hasRoles = () =>
    !!props.member?.orderedRoles.some((r) =>
      props.member?.server ? props.member.server.roles.has(r.id) : true,
    );

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      minWidth={900}
      padding={0}
      radius={16}
    >
      <div class={frame}>
        <ProfileHero
          full
          user={props.user}
          member={props.member}
          bannerUrl={query.data?.animatedBannerURL}
          onClickBanner={
            query.data?.banner
              ? () =>
                  openModal({ type: "image_viewer", file: query.data!.banner! })
              : undefined
          }
          onClickAvatar={() => {
            // zz: the avatar shown is the server one when there is one
            const file = props.member?.avatar ?? props.user.avatar;
            if (file) openModal({ type: "image_viewer", file });
          }}
          actions={
            <>
              <ProfileMainActions user={props.user} onClose={props.onClose} />
              <ProfileIconActions
                big
                friend
                user={props.user}
                member={props.member}
                onClose={props.onClose}
              />
            </>
          }
        />

        <div class={content}>
          <Show
            when={mutuals.data?.groups.length || mutuals.data?.users.length}
          >
            <div role="tablist" class={tabs}>
              <button
                type="button"
                role="tab"
                class={tabButton}
                aria-selected={tab() === "overview"}
                onClick={() => setTab("overview")}
              >
                <Trans>Overview</Trans>
              </button>
              <Show when={mutuals.data?.groups.length}>
                <button
                  type="button"
                  role="tab"
                  class={tabButton}
                  aria-selected={tab() === "servers"}
                  onClick={() => setTab("servers")}
                >
                  <Trans>Mutual servers · {mutuals.data!.groups.length}</Trans>
                </button>
              </Show>
              <Show when={mutuals.data?.users.length}>
                <button
                  type="button"
                  role="tab"
                  class={tabButton}
                  aria-selected={tab() === "friends"}
                  onClick={() => setTab("friends")}
                >
                  <Trans>Mutual friends · {mutuals.data!.users.length}</Trans>
                </button>
              </Show>
            </div>
          </Show>

          <Switch>
            <Match when={tab() === "servers"}>
              <div class={list}>
                <For each={mutuals.data?.groups}>
                  {(group) => (
                    <button
                      type="button"
                      class={listRow}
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
                      <span class={listName}>{group.name}</span>
                    </button>
                  )}
                </For>
              </div>
            </Match>
            <Match when={tab() === "friends"}>
              <div class={list}>
                <For each={mutuals.data?.users}>
                  {(user) => (
                    <button
                      type="button"
                      class={listRow}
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
                      <span class={listName}>{user.displayName}</span>
                    </button>
                  )}
                </For>
              </div>
            </Match>
            <Match when={true}>
              <div class={grid} data-activity={!!userActivity(props.user)}>
                <Show when={userActivity(props.user)}>
                  {(activity) => <ActivityBlock activity={activity()} full />}
                </Show>
                <Show when={query.data?.content}>
                  <ProfileSection title={t`About me`}>
                    <div class={bio}>
                      <Markdown content={query.data!.content!} />
                    </div>
                  </ProfileSection>
                </Show>
                <ProfileSection title={t`With us`}>
                  <span class={dateRow}>
                    <span class={muted}>
                      <Trans>In Stoyak</Trans>
                    </span>
                    {shortDate(props.user.createdAt)}
                  </span>
                  <Show when={props.member}>
                    <span class={dateRow}>
                      <span class={muted}>
                        <Trans>On «{props.member!.server!.name}»</Trans>
                      </span>
                      {shortDate(props.member!.joinedAt)}
                    </span>
                  </Show>
                </ProfileSection>
                <Show when={hasRoles()}>
                  <ProfileSection title={t`Roles`}>
                    <ProfileRoleChips member={props.member} />
                  </ProfileSection>
                </Show>
                <Show when={props.user.badges}>
                  <div class={badges}>
                    <Profile.Badges user={props.user} />
                  </div>
                </Show>
              </div>
            </Match>
          </Switch>
        </div>
      </div>
    </Dialog>
  );
}

const frame = css({
  // clip the banner to the dialog corners (16px minus the 1px hairline)
  borderRadius: "15px",
  overflow: "hidden",
  display: "flex",
  flexDirection: "column",
  color: "var(--md-sys-color-on-surface)",
  fontSize: "14px",
  background: "var(--md-sys-color-surface-container-high)",
});

const content = css({
  display: "flex",
  flexDirection: "column",
  gap: "20px",
  padding: "20px 28px 28px",
});

const tabs = css({
  display: "flex",
  gap: "20px",
  borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
});

const tabButton = css({
  height: "40px",
  padding: 0,
  border: 0,
  borderBottom: "2px solid transparent",
  marginBottom: "-1px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": { color: "var(--md-sys-color-on-surface)" },
  "&[aria-selected=true]": {
    fontWeight: 600,
    color: "var(--md-sys-color-on-surface)",
    borderBottomColor: "var(--md-sys-color-primary)",
  },
});

const grid = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "16px",
  alignItems: "start",
  // an odd last section takes the whole row (zz: the activity is a whole
  // row of its own, so with it the count is shifted by one)
  "&[data-activity=false] > :last-child:nth-child(odd)": {
    gridColumn: "1 / -1",
  },
  "&[data-activity=true] > :first-child, &[data-activity=true] > :last-child:nth-child(even)":
    { gridColumn: "1 / -1" },
});

const bio = css({
  lineHeight: 1.5,
  userSelect: "text",
  maxHeight: "240px",
  overflowY: "auto",
});

const dateRow = css({
  display: "flex",
  justifyContent: "space-between",
  gap: "12px",
});

const muted = css({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  color: "var(--md-sys-color-on-surface-variant)",
});

// the old badges card, restyled to sit among the dark sections
const badges = css({
  "& > div": {
    height: "auto",
    aspectRatio: "auto",
    padding: "16px",
    borderRadius: "12px",
    background: "var(--md-sys-color-surface-container-lowest)",
  },
});

const list = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  maxHeight: "320px",
  overflowY: "auto",
});

const listRow = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "52px",
  paddingInline: "10px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface)",
  background: "transparent",
  "&:hover": { background: "var(--md-sys-color-surface-container)" },
});

const listName = css({
  fontWeight: 500,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
