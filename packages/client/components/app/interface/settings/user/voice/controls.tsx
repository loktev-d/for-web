import { For, JSX } from "solid-js";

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
