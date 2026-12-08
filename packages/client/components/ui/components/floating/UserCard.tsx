import { useQuery } from "@tanstack/solid-query";
import { JSX, Show, onMount } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useDevice } from "@revolt/common";
import { useModals } from "@revolt/modal";

import { Profile } from "../features";
import { ActivityBlock, userActivity } from "../features/profiles/Activity";
import {
  ProfileHero,
  ProfileIconActions,
  ProfileQuickMessage,
  ProfileRoleChips,
  sectionTitle,
  useShortDate,
} from "../features/profiles/StoyakProfile";

/**
 * User Card
 *
 * zz: laid out like the Stoyak Profile mockup (card on click on a name)
 */
export function UserCard(
  props: JSX.Directives["floating"]["userCard"] &
    object & { onClose: () => void },
) {
  const { isMobile } = useDevice();
  const { openModal } = useModals();
  const shortDate = useShortDate();
  const query = useQuery(() => ({
    queryKey: ["profile", props.user.id],
    queryFn: () => props.user.fetchProfile(),
  }));

  function openFull() {
    openModal({ type: "user_profile", user: props.user, member: props.member });
    props.onClose();
  }

  onMount(() => {
    if (isMobile) openFull();
  });

  const hasRoles = () =>
    !!props.member?.orderedRoles.some((r) =>
      props.member?.server ? props.member.server.roles.has(r.id) : true,
    );

  return (
    <Show when={!isMobile}>
      <div
        use:invisibleScrollable={{ class: card }}
        role="dialog"
        on:pointerdown={(e) => {
          // keep focus in the composer, except for our own text box
          if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
        }}
      >
        <ProfileHero
          user={props.user}
          member={props.member}
          bannerUrl={query.data?.animatedBannerURL}
          onClickBanner={openFull}
          onClickAvatar={openFull}
          actions={
            <ProfileIconActions
              user={props.user}
              member={props.member}
              onClose={props.onClose}
              friend
            />
          }
        />
        <div class={body}>
          <Show when={userActivity(props.user)}>
            {(activity) => <ActivityBlock activity={activity()} />}
          </Show>
          <Show when={hasRoles()}>
            <div class={block}>
              <span class={sectionTitle}>
                <Trans>Roles</Trans>
              </span>
              <ProfileRoleChips member={props.member} />
            </div>
          </Show>
          <Show when={props.bot}>
            <Profile.Owner bot={props.bot!} />
          </Show>
          <span class={since}>
            <Show
              when={props.member}
              fallback={
                <Trans>In Stoyak since {shortDate(props.user.createdAt)}</Trans>
              }
            >
              <Trans>
                On the server since {shortDate(props.member!.joinedAt)}
              </Trans>
            </Show>
          </span>
          <ProfileQuickMessage
            user={props.user}
            name={props.member?.displayName ?? props.user.displayName}
            onClose={props.onClose}
          />
        </div>
      </div>
    </Show>
  );
}

const card = css({
  width: "340px",
  maxHeight: "min(560px, calc(100vh - 32px))",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-high)",
  border: "1px solid var(--md-sys-color-surface-container-highest)",
  borderRadius: "14px",
  boxShadow: "0 20px 48px rgba(0, 0, 0, 0.5)",
  fontSize: "14px",
});

const body = css({
  display: "flex",
  flexDirection: "column",
  gap: "14px",
  padding: "14px 16px 16px",
});

const block = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
});

const since = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});
