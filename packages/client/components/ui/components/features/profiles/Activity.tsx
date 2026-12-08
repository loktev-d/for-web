import { Show, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { User } from "@stoat/lib";
import { css } from "styled-system/css";

import { CONFIGURATION } from "@revolt/common";

import { Symbol } from "../../utils";

/**
 * zz: game activity that Stoyak reports (status.activity of our server fork)
 */
export interface UserActivity {
  name: string;
  details?: string;
  state?: string;
  started_at?: string;
  application_id?: string;
  icon?: string;
  large_image?: string;
  large_text?: string;
  small_image?: string;
  small_text?: string;
}

/**
 * What the user is playing, if they are online
 */
export function userActivity(user?: User): UserActivity | undefined {
  if (!user?.online) return;
  return (user.status as { activity?: UserActivity } | undefined)?.activity;
}

const ORIGIN = `https://${CONFIGURATION.DEFAULT_HOST}`;
const ID = /^[0-9]+$/;
const HASH = /^[0-9A-Za-z_]+$/;

/**
 * Image of a Rich Presence key, through our proxy (Discord is blocked here)
 *
 * Stoyak sends asset ids (digits) or "mp:external/..." media keys
 */
function assetUrl(activity: UserActivity, key?: string) {
  if (!key) return;
  if (key.startsWith("mp:external/") && !key.includes(".."))
    return `${ORIGIN}/dmedia/${key.slice(3)}`;
  if (
    ID.test(key) &&
    activity.application_id &&
    ID.test(activity.application_id)
  )
    return `${ORIGIN}/dcdn/app-assets/${activity.application_id}/${key}.png`;
}

/**
 * Big picture: the game's Rich Presence image, else its icon
 */
function largeImage(activity: UserActivity) {
  return (
    assetUrl(activity, activity.large_image) ??
    (activity.icon &&
    HASH.test(activity.icon) &&
    activity.application_id &&
    ID.test(activity.application_id)
      ? `${ORIGIN}/dcdn/app-icons/${activity.application_id}/${activity.icon}.png?size=128`
      : undefined)
  );
}

// one clock for every "for 2 h 14 min" on screen
const [now, setNow] = createSignal(Date.now());
setInterval(() => setNow(Date.now()), 30_000);

/**
 * "for 2 h 14 min" since the game started
 */
export function ActivityElapsed(props: { startedAt?: string; bare?: boolean }) {
  const { t } = useLingui();
  const minutes = () =>
    props.startedAt
      ? Math.max(0, Math.floor((now() - Date.parse(props.startedAt)) / 60_000))
      : NaN;

  return (
    <Show when={!Number.isNaN(minutes())}>
      {props.bare
        ? minutes() < 60
          ? t`${minutes()} min`
          : t`${Math.floor(minutes() / 60)} h ${minutes() % 60} min`
        : minutes() < 1
          ? t`just started`
          : minutes() < 60
            ? t`for ${minutes()} min`
            : t`for ${Math.floor(minutes() / 60)} h ${minutes() % 60} min`}
    </Show>
  );
}

/**
 * Game picture with the small Rich Presence image in the corner
 */
export function ActivityImage(props: {
  activity: UserActivity;
  size: number;
  /** colour around the small image, the surface the picture sits on */
  background?: string;
}) {
  const [failed, setFailed] = createSignal(false);
  const src = () => (failed() ? undefined : largeImage(props.activity));
  const small = () => assetUrl(props.activity, props.activity.small_image);

  return (
    <span
      class={image}
      style={{
        width: `${props.size}px`,
        height: `${props.size}px`,
        "border-radius": props.size > 60 ? "10px" : "8px",
        "--zz-image-bg": props.background,
      }}
      title={props.activity.large_text}
    >
      <Show
        when={src()}
        fallback={<Symbol size={props.size / 2}>sports_esports</Symbol>}
      >
        <img src={src()} alt="" onError={() => setFailed(true)} />
      </Show>
      <Show when={small()}>
        <img
          class={smallImage}
          src={small()}
          alt=""
          title={props.activity.small_text}
          onError={(e) => e.currentTarget.remove()}
        />
      </Show>
    </span>
  );
}

/**
 * "PLAYING" block of the profile card (small) and the full profile (full)
 */
export function activityLines(activity: UserActivity) {
  return [activity.details, activity.state].filter(Boolean).join(" · ");
}

export function ActivityBlock(props: {
  activity: UserActivity;
  full?: boolean;
  /** MobileProfile mockup: the full layout, a bit smaller */
  mobile?: boolean;
}) {
  const full = () => props.full || props.mobile;
  const lines = () => activityLines(props.activity);

  const header = (
    <span class={title}>
      <Trans>Playing</Trans>
    </span>
  );

  return (
    <section class={block} data-full={full()} data-mobile={props.mobile}>
      <Show when={!full()}>
        <span class={titleRow}>
          <Symbol size={14} color="var(--zz-activity)">
            sports_esports
          </Symbol>
          {header}
        </span>
      </Show>
      <div class={row} data-full={full()}>
        <ActivityImage
          activity={props.activity}
          size={props.full ? 72 : 56}
          background={
            props.mobile
              ? "var(--md-sys-color-surface-container-lowest)"
              : undefined
          }
        />
        <div class={text}>
          <Show when={full()}>{header}</Show>
          <span class={name} data-full={props.full}>
            {props.activity.name}
          </span>
          <Show when={lines()}>
            <span class={detail} data-full={full()}>
              {lines()}
            </span>
          </Show>
          <Show when={props.activity.started_at}>
            <span class={elapsed} data-full={full()}>
              <ActivityElapsed startedAt={props.activity.started_at} />
            </span>
          </Show>
        </div>
      </div>
    </section>
  );
}

/**
 * "Playing <game>" line under a name in lists, instead of the status text
 */
export function ActivityLine(props: { activity: UserActivity }) {
  return (
    <span class={line}>
      <Symbol size={14} color="var(--zz-activity)">
        sports_esports
      </Symbol>
      <span class={lineText}>
        <Trans>
          Playing <b>{props.activity.name}</b>
        </Trans>
      </span>
    </span>
  );
}

const block = css({
  "--zz-activity": "var(--md-sys-color-tertiary)",
  display: "flex",
  flexDirection: "column",
  gap: "10px",
  padding: "12px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container-lowest)",
  "&[data-full=true]": { padding: "16px" },
  "&[data-mobile=true]": { padding: "14px", borderRadius: "14px" },
});

const titleRow = css({
  display: "flex",
  alignItems: "center",
  gap: "6px",
});

const title = css({
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-on-surface-variant)",
});

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  "&[data-full=true]": { gap: "16px" },
});

const image = css({
  position: "relative",
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "var(--md-sys-color-surface-container-highest)",
  "& > img:first-child": {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    borderRadius: "inherit",
  },
});

const smallImage = css({
  position: "absolute",
  right: "-4px",
  bottom: "-4px",
  width: "22px",
  height: "22px",
  borderRadius: "50%",
  objectFit: "cover",
  border:
    "3px solid var(--zz-image-bg, var(--md-sys-color-surface-container-lowest))",
  background:
    "var(--zz-image-bg, var(--md-sys-color-surface-container-lowest))",
});

const text = css({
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

const name = css({
  fontSize: "14px",
  fontWeight: 600,
  "&[data-full=true]": { fontSize: "16px" },
});

const detail = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface)",
  opacity: 0.8,
  "&[data-full=true]": { fontSize: "13px" },
});

const elapsed = css({
  fontSize: "12px",
  color: "var(--zz-activity)",
  "&[data-full=true]": { fontSize: "13px" },
});

const line = css({
  "--zz-activity": "var(--md-sys-color-tertiary)",
  display: "flex",
  alignItems: "center",
  gap: "4px",
  minWidth: 0,
});

const lineText = css({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  "& b": { fontWeight: 600 },
});
