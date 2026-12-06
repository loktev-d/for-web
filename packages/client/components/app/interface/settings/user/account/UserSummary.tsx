import { Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { User } from "@stoat/lib";
import { css } from "styled-system/css";

import { useTime } from "@revolt/i18n";
import { useState } from "@revolt/state";
import { Avatar } from "@revolt/ui";

import { ActionButton } from "../voice/controls";

/**
 * zz: own account header, a small take on the profile card of the
 * Profile mockup: 88px banner, 76px avatar ringed in the card colour
 * overlapping it by 36px, name 20/700, handle 13px
 */
export function UserSummary(props: {
  user: User;
  showBadges?: boolean;
  bannerUrl?: string;
  onEdit?: () => void;
}) {
  const dayjs = useTime();
  const state = useState();
  const joined = () => dayjs(props.user.createdAt).format("LL");

  return (
    <div class={box}>
      <div
        class={banner}
        style={
          props.bannerUrl
            ? { "background-image": `url("${props.bannerUrl}")` }
            : undefined
        }
      />
      <div class={body}>
        <div class={top}>
          <span
            class={avatarRing}
            style={{ "border-radius": `${state.theme.avatarRadius}%` }}
          >
            <Avatar
              src={props.user.animatedAvatarURL}
              fallback={props.user.displayName}
              size={66}
            />
          </span>
          <Show when={props.onEdit}>
            <ActionButton size="sm" onClick={() => props.onEdit?.()}>
              <Trans>Edit Profile</Trans>
            </ActionButton>
          </Show>
        </div>
        <div class={names}>
          <span class={displayName}>{props.user.displayName}</span>
          <span class={handle}>
            {props.user.username}#{props.user.discriminator}
            <Show when={props.user.pronouns}> · {props.user.pronouns}</Show>
          </span>
        </div>
        <Show when={props.showBadges}>
          <span class={since}>
            <Trans>Member since {joined()}</Trans>
          </span>
        </Show>
      </div>
    </div>
  );
}

const box = css({
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container-lowest)",
  overflow: "hidden",
  // zz: phone: a grouped card like the rest (MobileSettings mockup)
  _phone: {
    borderRadius: "14px",
    background: "var(--md-sys-color-surface-container-high)",
  },
});

const banner = css({
  height: "88px",
  background: "#4a4224",
  backgroundSize: "cover",
  backgroundPosition: "center",
});

const body = css({
  display: "flex",
  flexDirection: "column",
  gap: "14px",
  padding: "0 16px 16px",
});

const top = css({
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "space-between",
  marginTop: "-36px",
});

// 66px avatar + 5px ring = 76px, as the mockup's bordered circle
const avatarRing = css({
  display: "flex",
  padding: "5px",
  background: "var(--md-sys-color-surface-container-lowest)",
  _phone: { background: "var(--md-sys-color-surface-container-high)" },
});

const names = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  minWidth: 0,
});

const displayName = css({
  fontSize: "20px",
  fontWeight: 700,
  color: "var(--md-sys-color-on-surface)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const handle = css({
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const since = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});
