import { styled } from "styled-system/jsx";

/**
 * Common styles for sidebar
 */
export const SidebarBase = styled("div", {
  base: {
    display: "flex",
    flexShrink: 0,
    flexDirection: "column",
    overflow: "hidden",
    // zz: Main mockup: 8px below the top, only the top-left corner rounded
    marginTop: "8px",
    // ...but right under our own window title bar, which already is that strip
    "[data-window-frame] &": { marginTop: 0 },
    borderTopLeftRadius: "12px",
    // margin: "var(--gap-md) var(--gap-md) var(--gap-md) 0",
    // zz: Main / Home mockups: 256px
    width: "256px",

    fill: "var(--md-sys-color-on-surface)",
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-low)",

    "& a": {
      textDecoration: "none",
    },

    _phone: {
      flexGrow: 1,
      width: "auto",
      marginTop: 0,
      // zz: MobileChannels mockup: the channel pane's top-left corner is 16px
      borderTopLeftRadius: "16px",
    },
  },
});
