import { For, JSX, Show, splitProps } from "solid-js";

import { css } from "styled-system/css";

/**
 * zz: settings controls from the VoiceSettings mockup
 */

export function SettingsSection(props: {
  title: JSX.Element;
  children: JSX.Element;
  /** switch lists hang right under the title */
  list?: boolean;
}) {
  return (
    <section class={section} data-list={props.list}>
      <h2 class={sectionTitle}>{props.title}</h2>
      {props.children}
    </section>
  );
}

/** two equal columns, 12px apart */
export function FieldGrid(props: { children: JSX.Element }) {
  return <div class={grid}>{props.children}</div>;
}

export function Field(props: { label: JSX.Element; children: JSX.Element }) {
  return (
    <label class={field}>
      {props.label}
      {props.children}
    </label>
  );
}

export function SelectField<T extends string>(props: {
  value: T;
  options: { value: T; title: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <select
      class={select}
      value={props.value}
      onChange={(e) => props.onChange(e.currentTarget.value as T)}
    >
      <For each={props.options}>
        {(option) => (
          <option value={option.value} selected={option.value === props.value}>
            {option.title}
          </option>
        )}
      </For>
    </select>
  );
}

export function RangeField(props: {
  value: number;
  min: number;
  max: number;
  step: number;
  onInput: (value: number) => void;
  /** shown as the tooltip of the thumb */
  format?: (value: number) => string;
}) {
  return (
    <input
      type="range"
      class={range}
      min={props.min}
      max={props.max}
      step={props.step}
      value={props.value}
      title={props.format?.(props.value)}
      onInput={(e) => props.onInput(Number(e.currentTarget.value))}
    />
  );
}

export function SwitchRow(props: {
  title: JSX.Element;
  description?: JSX.Element;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      class={switchRow}
      aria-checked={props.checked}
      onClick={() => props.onChange(!props.checked)}
    >
      <span class={switchText}>
        <span class={switchTitle}>{props.title}</span>
        {props.description && (
          <span class={switchDescription}>{props.description}</span>
        )}
      </span>
      <span class={track} data-on={props.checked}>
        <span class={knob} />
      </span>
    </button>
  );
}

const section = css({
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  "&[data-list=true]": { gap: "2px" },
  "&[data-list=true] > h2": { marginBottom: "8px" },
});

const sectionTitle = css({
  margin: 0,
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-on-surface-variant)",
});

const grid = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "12px",
  _phone: { gridTemplateColumns: "minmax(0, 1fr)" },
});

const field = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const select = css({
  height: "40px",
  padding: "0 10px",
  borderRadius: "8px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  background: "var(--md-sys-color-surface-container-lowest)",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  fontSize: "14px",
  outline: 0,
  cursor: "pointer",
  "&:focus-visible": {
    borderColor:
      "color-mix(in srgb, var(--md-sys-color-primary) 45%, var(--md-sys-color-outline-variant))",
  },
});

const range = css({
  height: "40px",
  margin: 0,
  accentColor: "var(--md-sys-color-primary)",
  cursor: "pointer",
});

const switchRow = css({
  display: "flex",
  alignItems: "center",
  gap: "16px",
  padding: "12px 0",
  border: 0,
  borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  textAlign: "left",
  fontFamily: "inherit",
  // mockup rows use the browser's normal line height
  lineHeight: "normal",
  cursor: "pointer",
});

const switchText = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  flexGrow: 1,
  minWidth: 0,
});

const switchTitle = css({ fontSize: "14px", fontWeight: 500 });

const switchDescription = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const track = css({
  position: "relative",
  flexShrink: 0,
  width: "40px",
  height: "24px",
  borderRadius: "12px",
  background: "#3a3d44",
  transition: "background var(--transitions-fast)",
  "&[data-on=true]": { background: "var(--md-sys-color-primary)" },
  "&[data-on=true] > span": {
    left: "19px",
    background: "var(--md-sys-color-on-primary)",
  },
});

const knob = css({
  position: "absolute",
  top: "3px",
  left: "3px",
  width: "18px",
  height: "18px",
  borderRadius: "50%",
  background: "var(--md-sys-color-on-surface-variant)",
  transition: "left var(--transitions-fast)",
});

/* ------------------------------------------------------------------ */
/* zz: controls for the other settings pages, in the same language    */
/* ------------------------------------------------------------------ */

/**
 * Field for a group of buttons: same look as Field, but a div, since a
 * label would forward clicks on its text to the first button
 */
export function FieldGroup(props: {
  label: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <div role="group" class={field}>
      <span>{props.label}</span>
      {props.children}
    </div>
  );
}

/** a settings page: sections 26px apart (VoiceSettings mockup) */
export function SettingsPage(props: { children: JSX.Element }) {
  return <div class={page}>{props.children}</div>;
}

/**
 * Text input, 40px (Foundations / ServerSettings mockup inputs)
 */
export function TextInput(props: JSX.InputHTMLAttributes<HTMLInputElement>) {
  const [local, rest] = splitProps(props, ["class"]);
  return (
    <input
      {...rest}
      class={local.class ? `${textInput} ${local.class}` : textInput}
    />
  );
}

/**
 * Button per the Foundations mockup: primary / normal / quiet / danger;
 * md is 40px, sm is 34px (the VoiceSettings "test" button)
 */
export function ActionButton(
  props: JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "normal" | "quiet" | "danger";
    size?: "md" | "sm";
  },
) {
  const [local, rest] = splitProps(props, ["variant", "size", "type"]);
  return (
    <button
      type={local.type ?? "button"}
      {...rest}
      class={actionButton}
      data-variant={local.variant ?? "normal"}
      data-size={local.size ?? "md"}
    />
  );
}

/** square icon button, 34px (Profile mockup "more" button) */
export function IconAction(
  props: JSX.ButtonHTMLAttributes<HTMLButtonElement> & { label: string },
) {
  const [local, rest] = splitProps(props, ["label", "type"]);
  return (
    <button
      type={local.type ?? "button"}
      aria-label={local.label}
      title={local.label}
      {...rest}
      class={iconAction}
    />
  );
}

/** buttons side by side, 10px apart (Foundations mockup) */
export function ButtonRow(props: { children: JSX.Element }) {
  return <div class={buttonRow}>{props.children}</div>;
}

/** small grey note, 12px */
export function Hint(props: { children: JSX.Element }) {
  return <p class={hint}>{props.children}</p>;
}

/** panel: padding 14, radius 12 (VoiceSettings mockup threshold card) */
export function Card(props: { children: JSX.Element }) {
  return <div class={card}>{props.children}</div>;
}

/** title + grey line, the text half of a switch row */
export function RowText(props: {
  title: JSX.Element;
  description?: JSX.Element;
}) {
  return (
    <span class={switchText}>
      <span class={switchTitle}>{props.title}</span>
      {props.description && (
        <span class={switchDescription}>{props.description}</span>
      )}
    </span>
  );
}

/**
 * Row like a SwitchRow, but with any trailing content (buttons, a value,
 * a Toggle) and an optional leading icon. With onClick the whole row is a
 * button, so trailing content must not be interactive then.
 */
export function ListRow(props: {
  title: JSX.Element;
  description?: JSX.Element;
  icon?: JSX.Element;
  /** icon is a picture (avatar), drop the grey tile behind it */
  bareIcon?: boolean;
  trailing?: JSX.Element;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const inner = () => (
    <>
      {props.icon && (
        <span class={rowIcon} data-bare={props.bareIcon}>
          {props.icon}
        </span>
      )}
      <RowText title={props.title} description={props.description} />
      {props.trailing && <span class={rowTrailing}>{props.trailing}</span>}
    </>
  );

  return (
    <Show when={props.onClick} fallback={<div class={listRow}>{inner()}</div>}>
      <button
        type="button"
        class={listRow}
        data-clickable
        disabled={props.disabled}
        onClick={() => props.onClick?.()}
      >
        {inner()}
      </button>
    </Show>
  );
}

/** the switch of a SwitchRow on its own */
export function Toggle(props: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      class={toggleButton}
      aria-checked={props.checked}
      aria-label={props.label}
      onClick={() => props.onChange(!props.checked)}
    >
      <span class={track} data-on={props.checked}>
        <span class={knob} />
      </span>
    </button>
  );
}

/**
 * Pick one of a few, as the "Mode" cards of the VoiceSettings mockup.
 * Without descriptions the cards shrink to 40px, the field height.
 * onChange fires on every click, also on the current option.
 */
export function ChoiceGroup<T extends string>(props: {
  value: T | undefined;
  options: { value: T; title: JSX.Element; description?: JSX.Element }[];
  onChange: (value: T) => void;
  columns?: number;
  label?: string;
}) {
  const compact = () => !props.options.some((o) => o.description);
  return (
    <div
      role="radiogroup"
      aria-label={props.label}
      class={choiceGroup}
      style={{
        "grid-template-columns": `repeat(${props.columns ?? 2}, minmax(0, 1fr))`,
      }}
    >
      <For each={props.options}>
        {(option) => (
          <button
            type="button"
            role="radio"
            class={choice}
            data-compact={compact()}
            aria-checked={option.value === props.value}
            onClick={() => props.onChange(option.value)}
          >
            <span class={choiceTitle}>{option.title}</span>
            {option.description && (
              <span class={choiceDescription}>{option.description}</span>
            )}
          </button>
        )}
      </For>
    </div>
  );
}

/** colour dots, 28px with the selection ring (ServerSettings mockup) */
export function SwatchRow(props: {
  value?: string;
  colours: string[];
  onChange: (colour: string) => void;
  children?: JSX.Element;
}) {
  return (
    <div class={swatchRow}>
      <For each={props.colours}>
        {(colour) => (
          <button
            type="button"
            class={swatch}
            aria-label={colour}
            aria-pressed={props.value?.toLowerCase() === colour.toLowerCase()}
            style={{ background: colour }}
            onClick={() => props.onChange(colour)}
          />
        )}
      </For>
      {props.children}
    </div>
  );
}

const page = css({
  display: "flex",
  flexDirection: "column",
  gap: "26px",
});

const textInput = css({
  height: "40px",
  width: "100%",
  boxSizing: "border-box",
  padding: "0 12px",
  borderRadius: "8px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  background: "var(--md-sys-color-surface-container-lowest)",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  fontSize: "14px",
  outline: 0,
  "&:focus-visible": {
    borderColor:
      "color-mix(in srgb, var(--md-sys-color-primary) 45%, var(--md-sys-color-outline-variant))",
  },
  "&:user-invalid": { borderColor: "var(--md-sys-color-error)" },
  "&:disabled": { opacity: 0.5 },
});

const actionButton = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  flexShrink: 0,
  height: "40px",
  padding: "0 18px",
  borderRadius: "8px",
  border: 0,
  fontFamily: "inherit",
  fontSize: "14px",
  fontWeight: 500,
  lineHeight: "normal",
  whiteSpace: "nowrap",
  textDecoration: "none",
  cursor: "pointer",
  transition: "filter var(--transitions-fast)",
  background: "var(--md-sys-color-surface-container-highest)",
  color: "var(--md-sys-color-on-surface)",
  "&:hover:not(:disabled)": { filter: "brightness(1.12)" },
  "&:disabled": { opacity: 0.5, cursor: "default" },
  "&[data-variant=primary]": {
    background: "var(--md-sys-color-primary)",
    color: "var(--md-sys-color-on-primary)",
    fontWeight: 600,
  },
  "&[data-variant=quiet]": {
    border: "1px solid var(--md-sys-color-outline-variant)",
    background: "transparent",
  },
  "&[data-variant=danger]": {
    background: "#e5484d",
    color: "#fff",
    fontWeight: 600,
  },
  "&[data-size=sm]": {
    height: "34px",
    padding: "0 14px",
    fontSize: "13px",
  },
});

const iconAction = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: "34px",
  height: "34px",
  padding: 0,
  borderRadius: "8px",
  border: 0,
  background: "var(--md-sys-color-surface-container-highest)",
  color: "var(--md-sys-color-on-surface-variant)",
  cursor: "pointer",
  "&:hover:not(:disabled)": { color: "var(--md-sys-color-on-surface)" },
  "&:disabled": { opacity: 0.5, cursor: "default" },
});

const buttonRow = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "10px",
});

const hint = css({
  margin: 0,
  fontSize: "12px",
  lineHeight: 1.5,
  color: "var(--md-sys-color-on-surface-variant)",
  "& a": { color: "var(--md-sys-color-primary)", textDecoration: "none" },
  "& a:hover": { textDecoration: "underline" },
});

const card = css({
  display: "flex",
  flexDirection: "column",
  gap: "10px",
  padding: "14px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container)",
});

const listRow = css({
  display: "flex",
  alignItems: "center",
  gap: "16px",
  padding: "12px 0",
  border: 0,
  borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  textAlign: "left",
  fontFamily: "inherit",
  lineHeight: "normal",
  "&[data-clickable]": { cursor: "pointer" },
  "&[data-clickable]:disabled": { opacity: 0.5, cursor: "default" },
});

const rowIcon = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: "40px",
  height: "40px",
  marginRight: "-4px",
  borderRadius: "8px",
  background: "var(--md-sys-color-surface-container-highest)",
  color: "var(--md-sys-color-on-surface-variant)",
  overflow: "hidden",
  "&[data-bare=true]": { background: "transparent", borderRadius: 0 },
});

const rowTrailing = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  flexShrink: 0,
  color: "var(--md-sys-color-on-surface-variant)",
  fontSize: "13px",
});

const toggleButton = css({
  display: "flex",
  flexShrink: 0,
  padding: 0,
  border: 0,
  background: "transparent",
  cursor: "pointer",
});

const choiceGroup = css({
  display: "grid",
  gap: "12px",
  _phone: { gridTemplateColumns: "minmax(0, 1fr) !important" },
});

const choice = css({
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  minWidth: 0,
  padding: "14px",
  borderRadius: "12px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: "14px",
  lineHeight: "normal",
  cursor: "pointer",
  "&[aria-checked=true]": {
    borderColor: "var(--md-sys-color-primary)",
    background: "#2a2416",
  },
  "&[aria-checked=true] > span:nth-child(2)": { color: "#c9ccd2" },
  "&[data-compact=true]": {
    height: "40px",
    padding: "0 14px",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "8px",
  },
});

const choiceTitle = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  minWidth: 0,
  fontWeight: 600,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const choiceDescription = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const swatchRow = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "8px",
  minHeight: "40px",
});

const swatch = css({
  width: "28px",
  height: "28px",
  padding: 0,
  borderRadius: "50%",
  border: 0,
  cursor: "pointer",
  "&[aria-pressed=true]": {
    boxShadow:
      "0 0 0 2px var(--md-sys-color-surface-container-high), 0 0 0 4px var(--md-sys-color-on-surface)",
  },
});
