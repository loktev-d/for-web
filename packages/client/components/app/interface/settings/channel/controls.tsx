import { JSX, splitProps } from "solid-js";

import { css } from "styled-system/css";

/**
 * zz: channel settings pieces, in the language of user/voice/controls.tsx
 */

/**
 * Multi-line text field: the 40px TextInput look, growing with rows
 */
export function TextArea(
  props: JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const [local, rest] = splitProps(props, ["class"]);
  return (
    <textarea
      {...rest}
      class={local.class ? `${textArea} ${local.class}` : textArea}
    />
  );
}

/**
 * Labelled slot for a non-input control (file picker): same label look as
 * Field, but a div so clicks on the label don't open the picker
 */
export function FileField(props: {
  label: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <div class={fileField}>
      <span>{props.label}</span>
      {props.children}
    </div>
  );
}

/**
 * Card holding ListRows: the Card panel (radius 12), rows padded 14px from
 * its sides, 32px pictures, no line under the last row
 */
export function ListCard(props: { children: JSX.Element }) {
  return <div class={listCard}>{props.children}</div>;
}

/** read-only input with a button next to it, 10px apart */
export function InputRow(props: { children: JSX.Element }) {
  return <div class={inputRow}>{props.children}</div>;
}

const textArea = css({
  display: "block",
  width: "100%",
  minHeight: "40px",
  boxSizing: "border-box",
  padding: "10px 12px",
  borderRadius: "8px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  background: "var(--md-sys-color-surface-container-lowest)",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  fontSize: "14px",
  lineHeight: 1.45,
  outline: 0,
  resize: "vertical",
  "&:focus-visible": {
    borderColor:
      "color-mix(in srgb, var(--md-sys-color-primary) 45%, var(--md-sys-color-outline-variant))",
  },
  "&:user-invalid": { borderColor: "var(--md-sys-color-error)" },
  "&:disabled": { opacity: 0.5 },
  _phone: { minHeight: "44px", borderRadius: "10px", fontSize: "15px" },
});

// same label look as Field: 13px, 6px above the control
const fileField = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const listCard = css({
  display: "flex",
  flexDirection: "column",
  padding: "0 14px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container)",
  "& > *:last-child": { borderBottom: 0 },
  // ListRow's picture slot is 40px; avatars here are 32px
  "& [data-bare=true]": { width: "32px", height: "32px" },
  // zz: phone: the rows draw the grouped card themselves
  _phone: { padding: 0, borderRadius: 0, background: "transparent" },
});

const inputRow = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  "& > input": { flexGrow: 1, minWidth: 0 },
});
