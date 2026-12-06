import { JSX, Show, splitProps } from "solid-js";

import { css } from "styled-system/css";

/**
 * zz: shared bits for redesigned dialog forms (see AddFriend, CreateServer,
 * CreateGroup). Inputs come from the settings controls:
 * `TextInput` / `ActionButton` / `Toggle` in
 * "@revolt/app/interface/settings/user/voice/controls"
 */

/** Column of fields, 14px apart; submits on Enter via a hidden button */
export function DialogForm(
  props: JSX.FormHTMLAttributes<HTMLFormElement> & { onSubmit: () => void },
) {
  const [local, rest] = splitProps(props, ["onSubmit", "children"]);
  return (
    <form
      {...rest}
      class={stack}
      onSubmit={(e) => {
        e.preventDefault();
        local.onSubmit();
      }}
    >
      {local.children}
      <button type="submit" hidden />
    </form>
  );
}

/** Label 13px above the control, optional hint (12px) or error below */
export function DialogField(props: {
  label?: JSX.Element;
  hint?: JSX.Element;
  error?: JSX.Element | false;
  children: JSX.Element;
}) {
  return (
    <label class={field}>
      <Show when={props.label}>
        <span>{props.label}</span>
      </Show>
      {props.children}
      <Show
        when={props.error}
        fallback={
          <Show when={props.hint}>
            <span class={hint}>{props.hint}</span>
          </Show>
        }
      >
        <span class={error}>{props.error}</span>
      </Show>
    </label>
  );
}

/** Body text of a dialog, 13px / 1.5, on-surface-variant */
export function DialogText(props: { children: JSX.Element }) {
  return <p class={text}>{props.children}</p>;
}

/** Quoted content block (message preview etc.), per the Overlays mockup */
export function DialogQuote(props: { children: JSX.Element }) {
  return <div class={quote}>{props.children}</div>;
}

const stack = css({
  display: "flex",
  flexDirection: "column",
  gap: "14px",
});

const field = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const hint = css({
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
});

const error = css({
  fontSize: "12px",
  color: "var(--md-sys-color-error)",
});

const text = css({
  margin: 0,
  fontSize: "13px",
  lineHeight: 1.5,
  color: "var(--md-sys-color-on-surface-variant)",
});

const quote = css({
  padding: "10px 12px",
  borderRadius: "10px",
  fontSize: "13px",
  color: "#c9ccd2",
  background: "var(--md-sys-color-surface-container-lowest)",
});
