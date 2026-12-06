import { Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { styled } from "styled-system/jsx";

/**
 * Divider line
 */
const Base = styled("div", {
  base: {
    // zz: centred date between two hairlines, "new" label on the right
    display: "flex",
    userSelect: "none",
    alignItems: "center",
    gap: "12px",
    // mockup: padding 12px 20px from the column edge; main already has 8px
    margin: "12px",

    fontSize: "12px",
    fontWeight: 600,
    color: "var(--md-sys-color-outline)",

    "&::before, &::after": {
      content: "''",
      flexGrow: 1,
      height: "1px",
      background: "var(--md-sys-color-surface-container-highest)",
    },

    "& time": {
      flexShrink: 0,
    },

    // zz: MobileChat mockup: 14px from the screen edges (list adds 8)
    _phone: { marginInline: "6px" },
  },
  variants: {
    unread: {
      true: {
        // mockup: padding 10px 20px 4px, one amber line, label on the right
        margin: "10px 12px 4px",
        // MobileChat mockup: 10px between the line and the label
        _phone: { gap: "10px" },
        color: "var(--md-sys-color-primary)",
        "&::before, &::after": {
          background:
            "color-mix(in srgb, var(--md-sys-color-primary) 38%, var(--md-sys-color-surface-container-high))",
        },
        "&::after": {
          order: 1,
        },
        "&:not(:has(time))::after": {
          display: "none",
        },
      },
      false: {},
    },
  },
  defaultVariants: {
    unread: false,
  },
});

/**
 * Unread indicator
 */
const Unread = styled("div", {
  base: {
    order: 2,
    fontSize: "12px",
    fontWeight: 700,
    color: "var(--md-sys-color-primary)",
  },
});

interface Props {
  /**
   * Display the date
   */
  date?: string;

  /**
   * Show unread indicator
   */
  unread?: boolean;
}

/**
 * Generic message divider
 */
export function MessageDivider(props: Props) {
  return (
    <Base unread={props.unread}>
      <Show when={props.unread}>
        <Unread>
          <Trans>NEW</Trans>
        </Unread>
      </Show>
      <Show when={props.date}>
        <time>{props.date}</time>
      </Show>
    </Base>
  );
}
