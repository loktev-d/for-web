import { JSX, Show } from "solid-js";

import { styled } from "styled-system/jsx";

/**
 * Container and shared styling for authentication page flows.
 */
/**
 * zz: Login mockup: a 380px column, 18px between blocks, amber 46px button
 */
export const FlowBase = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    maxWidth: "380px",
    gap: "18px",

    "& form, & form mdui-text-field": {
      width: "100%",
    },

    "& form > div": {
      gap: "18px",
    },

    '& form button[type="submit"]': {
      width: "100%",
      height: "46px",
      borderRadius: "10px",
      fontSize: "15px",
      fontWeight: 600,
      background: "var(--md-sys-color-primary)",
      color: "var(--md-sys-color-on-primary)",
    },

    "& .auth-help-links": {
      width: "100%",
      marginBlock: "-4px 2px",
    },

    "& .auth-help-links a, & .auth-help-links button": {
      width: "100%",
    },

    "& > a, & form a, & .auth-footer a": {
      color: "var(--md-sys-color-primary)",
      textDecoration: "none",
    },

    "& > a > button": {
      width: "100%",
    },

    "& .auth-footer": {
      margin: 0,
      textAlign: "center",
      fontSize: "13px",
      color: "var(--md-sys-color-on-surface-variant)",
    },
  },
});

const Heading = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",

    "& h1": {
      margin: 0,
      color: "var(--md-sys-color-on-surface)",
      fontSize: "26px",
      fontWeight: 700,
      lineHeight: 1.2,
    },

    "& p": {
      margin: 0,
      color: "var(--md-sys-color-on-surface-variant)",
      fontSize: "14px",
      lineHeight: 1.45,
    },
  },
});

/**
 * Common heading for all logged-out flows.
 */
export function FlowTitle(props: {
  children: JSX.Element;
  subtitle?: JSX.Element;
}) {
  return (
    <Heading>
      <h1>{props.children}</h1>
      <Show when={props.subtitle}>
        <p>{props.subtitle}</p>
      </Show>
    </Heading>
  );
}
