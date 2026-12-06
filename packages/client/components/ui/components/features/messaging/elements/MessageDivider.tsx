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
    margin: "12px 12px 8px 8px",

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
  },
  variants: {
    unread: {
      true: {
        color: "var(--md-sys-color-primary)",
        "&::before, &::after": {
          background:
            "color-mix(in srgb, var(--md-sys-color-primary) 40%, transparent)",
        },
        "&::after": {
          order: 1,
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
