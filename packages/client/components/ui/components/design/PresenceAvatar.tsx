import { Show } from "solid-js";

import type { API } from "@stoat/lib";
import { css } from "styled-system/css";

/**
 * zz: round avatar with an optional ring and a presence dot whose size,
 * border and offset are given in pixels, so they can match the mockups
 * exactly (the stock Avatar scales the dot to 10/32 of the avatar, which is
 * far too big on large avatars)
 *
 * The ring and the dot border use --avatar-ring, so a hovered row can change
 * it together with its own background.
 */
export function PresenceAvatar(props: {
  src?: string;
  fallback?: string;
  /** image diameter, without the ring */
  size: number;
  /** ring around the image */
  ring?: number;
  /** presence; no dot when undefined */
  presence?: API.Presence | null;
  /** dot fill diameter */
  dot?: number;
  /** dot border width */
  dotBorder?: number;
  /** dot distance from the right / bottom edge of the whole box */
  dotOffset?: number;
  onClick?: (e: MouseEvent) => void;
  interactive?: boolean;
}) {
  const ring = () => props.ring ?? 0;
  const outer = () => props.size + ring() * 2;

  return (
    <span
      class={box}
      data-interactive={props.interactive}
      style={{ width: `${outer()}px`, height: `${outer()}px` }}
      onClick={(e) => props.onClick?.(e)}
    >
      <Show
        when={props.src}
        fallback={
          <span
            class={fallback}
            style={{
              "border-width": `${ring()}px`,
              "font-size": `${Math.round(props.size * 0.4)}px`,
            }}
          >
            {props.fallback?.slice(0, 1).toUpperCase()}
          </span>
        }
      >
        <img
          class={image}
          src={props.src}
          alt=""
          draggable={false}
          style={{ "border-width": `${ring()}px` }}
        />
      </Show>
      <Show when={props.presence !== undefined && props.dot}>
        <span
          class={dot}
          style={{
            // border-box everywhere: the box is the fill plus both borders
            width: `${props.dot! + (props.dotBorder ?? 0) * 2}px`,
            height: `${props.dot! + (props.dotBorder ?? 0) * 2}px`,
            "border-width": `${props.dotBorder ?? 0}px`,
            right: `${props.dotOffset ?? 0}px`,
            bottom: `${props.dotOffset ?? 0}px`,
            background: `var(--brand-presence-${(props.presence ?? "Invisible").toLowerCase()})`,
          }}
        />
      </Show>
    </span>
  );
}

const box = css({
  position: "relative",
  flexShrink: 0,
  display: "block",
  "&[data-interactive=true]": { cursor: "pointer" },
});

const image = css({
  display: "block",
  width: "100%",
  height: "100%",
  boxSizing: "border-box",
  borderRadius: "50%",
  borderStyle: "solid",
  borderColor: "var(--avatar-ring, var(--md-sys-color-surface-container-high))",
  objectFit: "cover",
  background: "var(--avatar-ring, var(--md-sys-color-surface-container-high))",
});

const fallback = css({
  display: "grid",
  placeItems: "center",
  width: "100%",
  height: "100%",
  boxSizing: "border-box",
  borderRadius: "50%",
  borderStyle: "solid",
  borderColor: "var(--avatar-ring, var(--md-sys-color-surface-container-high))",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
});

const dot = css({
  position: "absolute",
  boxSizing: "border-box",
  borderRadius: "50%",
  borderStyle: "solid",
  borderColor: "var(--avatar-ring, var(--md-sys-color-surface-container-high))",
});
