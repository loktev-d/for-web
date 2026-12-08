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
      class={`${switchRow} ${phoneRow}`}
      data-row
      data-desc={!!props.description}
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
  // zz: MobileSettings mockup: title 8px over its card, rows of a run touch
  _phone: {
    gap: 0,
    "&[data-list=true]": { gap: 0 },
    "&[data-list=true] > h2": { marginBottom: 0 },
    "& > * + *": { marginTop: "12px" },
    "& > h2 + *": { marginTop: "8px" },
    "& > [data-row] + [data-row]": { marginTop: 0 },
  },
});

/**
 * zz: phone rows (MobileSettings mockup): rows that follow each other form
 * one grouped card, radius 14 on surface-container-high, 52px rows (60px
 * with a description) padded 14px, 1px dividers between them. Rows carry
 * `data-row` for this; the last row of a run drops its divider.
 */
export const phoneRow = css({
  _phone: {
    boxSizing: "border-box",
    minHeight: "52px",
    paddingInline: "14px",
    paddingBlock: "8px",
    background: "var(--md-sys-color-surface-container-high)",
    borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
    "&[data-desc=true]": { minHeight: "60px" },
    // rows with their own vertical padding inside
    "&[data-row=flush]": { paddingBlock: 0 },
    "&:not([data-row] + [data-row])": {
      borderTopLeftRadius: "14px",
      borderTopRightRadius: "14px",
    },
    "&:not(:has(+ [data-row]))": {
      borderBottomLeftRadius: "14px",
      borderBottomRightRadius: "14px",
      borderBottom: 0,
    },
  },
});

const sectionTitle = css({
  margin: 0,
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-on-surface-variant)",
  _phone: { marginInline: "4px" },
});

const grid = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "12px",
  _phone: {
    gridTemplateColumns: "minmax(0, 1fr)",
    // zz: labelled fields become one grouped card; a select sits right of
    // its label, as the mockup's "device" row
    "&:has(> label)": {
      gap: 0,
      borderRadius: "14px",
      overflow: "hidden",
      background: "var(--md-sys-color-surface-container-high)",
    },
    "&:has(> label) > *": {
      padding: "12px 14px",
      borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
    },
    "&:has(> label) > *:last-child": { borderBottom: 0 },
    "&:has(> label) > label:has(select)": {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "12px",
      minHeight: "52px",
      boxSizing: "border-box",
      paddingBlock: "4px",
      whiteSpace: "nowrap",
      fontSize: "15px",
      color: "var(--md-sys-color-on-surface)",
    },
    // zz: the label text keeps one line, the select takes the rest and ellipsizes
    "&:has(> label) > label:has(select) > select": {
      flex: "1 1 0",
      width: 0,
      minWidth: 0,
    },
    "&:has(> label) > label select": {
      height: "44px",
      padding: 0,
      border: 0,
      background: "transparent",
      color: "var(--md-sys-color-on-surface-variant)",
      fontSize: "15px",
      textAlign: "right",
      textOverflow: "ellipsis",
    },
  },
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
  _phone: { height: "44px", borderRadius: "10px", fontSize: "15px" },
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
  _phone: { height: "32px" },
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
  _phone: { gap: "14px" },
});

const switchText = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  flexGrow: 1,
  minWidth: 0,
});

const switchTitle = css({
  fontSize: "14px",
  fontWeight: 500,
  // zz: MobileSettings mockup row labels: 15px, regular
  _phone: { fontSize: "15px", fontWeight: 400 },
});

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
  // zz: MobileSettings mockup switch: 48x28, 22px knob
  _phone: {
    width: "48px",
    height: "28px",
    borderRadius: "14px",
    "&[data-on=true] > span": { left: "23px" },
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
  _phone: { width: "22px", height: "22px" },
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
    <span class={switchText} data-text>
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
    <Show
      when={props.onClick}
      fallback={
        <div
          class={`${listRow} ${phoneRow}`}
          data-row
          data-desc={!!props.description}
        >
          {inner()}
        </div>
      }
    >
      <button
        type="button"
        class={`${listRow} ${phoneRow}`}
        data-row
        data-desc={!!props.description}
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
      data-compact={compact()}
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

/**
 * Segmented choice of a few short options, one line (GameOverlaySettings
 * mockup): 30px buttons in a 2px-padded well, the current one amber
 */
export function Segmented<T extends string>(props: {
  value: T;
  options: { value: T; title: JSX.Element }[];
  onChange: (value: T) => void;
  label?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={props.label}
      class={segmented}
      style={{
        "grid-template-columns": `repeat(${props.options.length}, minmax(0, 1fr))`,
      }}
    >
      <For each={props.options}>
        {(option) => (
          <button
            type="button"
            role="radio"
            class={segment}
            aria-checked={option.value === props.value}
            onClick={() => props.onChange(option.value)}
          >
            {option.title}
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
  // zz: MobileSettings mockup: 22px between groups
  _phone: { gap: "22px" },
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
  _phone: { height: "44px", borderRadius: "10px", fontSize: "15px" },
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
  // zz: MobileSettings mockup button: 44px, radius 10
  _phone: {
    height: "44px",
    borderRadius: "10px",
    "&[data-size=sm]": { height: "36px", borderRadius: "10px" },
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
  _phone: { width: "36px", height: "36px", borderRadius: "10px" },
});

const buttonRow = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "10px",
  // zz: phone: buttons share the row, wrapping as they need
  _phone: { "& > button": { flexGrow: 1 } },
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
  // zz: MobileSettings mockup grouped card
  _phone: {
    borderRadius: "14px",
    background: "var(--md-sys-color-surface-container-high)",
  },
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
  // zz: phone: trailing buttons that leave the text under 150px drop to
  // their own line, on the right
  _phone: {
    flexWrap: "wrap",
    columnGap: "14px",
    rowGap: "8px",
    "& > [data-text]": { flexBasis: "150px" },
    "& > [data-text] + *": { marginLeft: "auto" },
  },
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
  _phone: {
    gap: "8px",
    gridTemplateColumns: "minmax(0, 1fr) !important",
    // zz: short options without descriptions fit two to a line
    "&[data-compact=true]": {
      gridTemplateColumns: "repeat(2, minmax(0, 1fr)) !important",
    },
  },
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
  // zz: phone: options are grouped-card tiles, 44px when compact
  _phone: {
    borderRadius: "14px",
    borderColor: "transparent",
    background: "var(--md-sys-color-surface-container-high)",
    fontSize: "15px",
    "&[data-compact=true]": { height: "44px", borderRadius: "10px" },
    "&[aria-checked=true]": {
      borderColor: "var(--md-sys-color-primary)",
      background: "#2a2416",
    },
  },
});

const segmented = css({
  display: "grid",
  gap: "2px",
  padding: "2px",
  borderRadius: "8px",
  background: "var(--md-sys-color-surface-container-lowest)",
  border: "1px solid var(--md-sys-color-outline-variant)",
});

const segment = css({
  height: "30px",
  minWidth: 0,
  border: 0,
  borderRadius: "6px",
  background: "transparent",
  color: "var(--md-sys-color-on-surface-variant)",
  fontFamily: "inherit",
  fontSize: "12px",
  fontWeight: 500,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  cursor: "pointer",
  "&:hover": { color: "var(--md-sys-color-on-surface)" },
  "&[aria-checked=true]": {
    background: "#2a2416",
    color: "var(--md-sys-color-primary)",
    fontWeight: 600,
  },
  _phone: { height: "36px", fontSize: "14px" },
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
