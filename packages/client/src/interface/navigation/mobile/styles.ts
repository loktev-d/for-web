import { css } from "styled-system/css";

/**
 * zz: shared pieces of the phone tabs (MobileHome / MobileSettings mockups)
 */

/** whole tab: #121316 */
export const screen = css({
  flexGrow: 1,
  minHeight: 0,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  fontSize: "15px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-low)",
});

/** title row: 14px 16px 10px, 8px apart */
export const mobileHeader = css({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "8px",
  padding: "14px 16px 10px",
});

/** 22px bold title */
export const mobileTitle = css({
  margin: 0,
  flexGrow: 1,
  minWidth: 0,
  fontSize: "22px",
  fontWeight: 700,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

/** 44px square button, 12px corners, #23252b */
export const headerButton = css({
  flexShrink: 0,
  width: "44px",
  height: "44px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
  border: 0,
  borderRadius: "12px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
});

/** the #17181c sheet with 20px top corners holding the list */
export const sheetList = css({
  flexGrow: 1,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  padding: "10px 8px",
  borderRadius: "20px 20px 0 0",
  background: "var(--md-sys-color-surface-container-high)",
});

/** quiet line when a list is empty */
export const emptyLine = css({
  padding: "32px 16px",
  textAlign: "center",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface-variant)",
});
