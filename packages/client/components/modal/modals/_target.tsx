import { For, JSX, Show, splitProps } from "solid-js";

import { Message } from "@stoat/lib";
import { css } from "styled-system/css";

import { Markdown } from "@revolt/markdown";
import { Avatar, Symbol } from "@revolt/ui";

import { DialogQuote } from "./_form";

/**
 * zz: helpers for the redesigned moderation / confirmation dialogs
 * (ban, kick, timeout, report, delete message …), on top of _form.tsx
 */

/** Column of dialog content, 14px apart (Overlays mockup gap) */
export function DialogBody(props: { children: JSX.Element }) {
  return <div class={stack}>{props.children}</div>;
}

/**
 * Like DialogField, but a div: for button groups, where a <label> would
 * forward clicks on the caption to the first button
 */
export function DialogGroup(props: {
  label: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <div class={group}>
      <span>{props.label}</span>
      {props.children}
    </div>
  );
}

/** Who / what the action is about: avatar 36 + name in a quote block */
export function DialogTarget(props: {
  src?: string;
  name?: string;
  sub?: JSX.Element;
  shape?: "circle" | "rounded-square";
}) {
  return (
    <DialogQuote>
      <div class={target}>
        <Avatar
          src={props.src}
          fallback={props.name}
          size={36}
          shape={props.shape}
        />
        <div class={targetText}>
          <span class={targetName}>{props.name}</span>
          <Show when={props.sub}>
            <span class={targetSub}>{props.sub}</span>
          </Show>
        </div>
      </div>
    </DialogQuote>
  );
}

/** Message preview: author line and the text, clamped (Overlays mockup) */
export function MessageQuote(props: { message: Message }) {
  return (
    <DialogQuote>
      <div class={messageHead}>
        <Avatar
          src={props.message.animatedAvatarURL}
          fallback={props.message.username}
          size={20}
        />
        <span class={targetName}>{props.message.username}</span>
      </div>
      <Show when={props.message.content}>
        <div class={messageBody}>
          <Markdown content={props.message.content} disallowBigEmoji />
        </div>
      </Show>
      <For each={props.message.attachments}>
        {(file) => (
          <div class={attachment}>
            <Symbol size={16}>attach_file</Symbol>
            <span class={ellipsis}>{file.filename}</span>
          </div>
        )}
      </For>
    </DialogQuote>
  );
}

/** Multi-line input in the TextInput look, min 88px tall */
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

/** Radio / checkbox list rows, as in CreateGroup (44px rows, 28px avatar) */
export const pickList = css({
  display: "flex",
  flexDirection: "column",
  maxHeight: "264px",
  overflowY: "auto",
  margin: "-6px -8px 0",
});

export const pickRow = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minHeight: "44px",
  padding: "0 8px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface)",
  background: "transparent",
  "&:hover": { background: "var(--md-sys-color-surface-container-highest)" },
  _phone: { minHeight: "52px" },
});

export const pickName = css({
  flexGrow: 1,
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const pickEmpty = css({
  margin: 0,
  padding: "12px 8px",
  fontSize: "13px",
  color: "var(--md-sys-color-outline)",
});

/** checkbox square, 20px radius 6 */
export const pickBox = css({
  flexShrink: 0,
  width: "20px",
  height: "20px",
  display: "grid",
  placeItems: "center",
  borderRadius: "6px",
  border: "1.5px solid var(--md-sys-color-outline)",
  color: "var(--md-sys-color-on-primary)",
  "&[data-checked=true]": {
    borderColor: "var(--md-sys-color-primary)",
    background: "var(--md-sys-color-primary)",
  },
});

/** radio circle, 20px with a 10px dot */
export const pickRadio = css({
  flexShrink: 0,
  width: "20px",
  height: "20px",
  boxSizing: "border-box",
  borderRadius: "50%",
  border: "1.5px solid var(--md-sys-color-outline)",
  "&[data-checked=true]": {
    borderColor: "var(--md-sys-color-primary)",
    background:
      "radial-gradient(circle, var(--md-sys-color-primary) 0 5px, transparent 5.5px)",
  },
});

const stack = css({
  display: "flex",
  flexDirection: "column",
  gap: "14px",
});

const group = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const target = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
});

const targetText = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  minWidth: 0,
});

const targetName = css({
  fontSize: "14px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const targetSub = css({
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
});

const messageHead = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  marginBottom: "6px",
  "& span": { fontSize: "13px" },
});

const messageBody = css({
  maxHeight: "120px",
  overflow: "hidden",
  lineHeight: 1.5,
  wordBreak: "break-word",
  pointerEvents: "none",
  "& p": { margin: 0 },
});

const attachment = css({
  display: "flex",
  alignItems: "center",
  gap: "6px",
  marginTop: "6px",
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
});

const ellipsis = css({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const textArea = css({
  minHeight: "88px",
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  borderRadius: "8px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  background: "var(--md-sys-color-surface-container-lowest)",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  fontSize: "14px",
  lineHeight: 1.5,
  resize: "vertical",
  outline: 0,
  "&:focus-visible": {
    borderColor:
      "color-mix(in srgb, var(--md-sys-color-primary) 45%, var(--md-sys-color-outline-variant))",
  },
  "&:disabled": { opacity: 0.5 },
  _phone: { borderRadius: "10px", fontSize: "15px" },
});
