import { cva } from "styled-system/css";

/**
 * Styles for the main content of a page
 *
 * This creates a surface on the lowest level with appropriate padding and separation.
 */
export const main = cva({
  base: {
    flexGrow: 1,
    minWidth: 0,
    minHeight: 0,

    display: "flex",
    overflow: "hidden",
    flexDirection: "column",

    // zz: messages sit straight on the chat surface, no inset card
    paddingInline: "var(--gap-md)",
    margin: 0,
    borderRadius: 0,
    background: "transparent",
    paddingBottom: "env(keyboard-inset-height)",
  },
});
