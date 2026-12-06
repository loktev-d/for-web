import { For, JSX, Match, Show, Switch, splitProps } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { phoneRow } from "../user/voice/controls";

/**
 * zz: role list / role editor controls from the ServerSettings mockup
 */

/**
 * Settings pages with a 240px list next to the editor need more room than
 * the 680px column: 240 + 24 + 680 = 944px of content
 */
export const wideSettingsPage = css({
  // panda only types selectors that start or end with "&"
  // @ts-expect-error parent selector
  ".settings_cont:has(&)": { maxWidth: "992px" },
});

/** list column (240px) + editor column, 24px apart */
export const listEditorLayout = css({
  display: "flex",
  gap: "24px",
  alignItems: "flex-start",
  _tablet: { flexDirection: "column", alignItems: "stretch" },
});

export const listColumn = css({
  width: "240px",
  flexShrink: 0,
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  // <Draggable /> wraps the role rows in its own drop zone
  "& > [data-drop-zone]": {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  _tablet: { width: "auto" },
  // zz: phone: the roles form one grouped card (MobileSettings mockup)
  _phone: {
    gap: 0,
    "& > [data-drop-zone]": { gap: 0 },
    // the drop zone's last row runs on into "All members"
    "& > [data-drop-zone]:has(+ [data-row]) > [data-row]:last-child": {
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
    },
  },
});

export const editorColumn = css({
  flexGrow: 1,
  minWidth: 0,
  maxWidth: "680px",
  display: "flex",
  flexDirection: "column",
  gap: "18px",
});

/**
 * Dashed "New role" button on top of the list
 */
export function NewRoleButton(props: {
  onClick: () => void;
  children: JSX.Element;
}) {
  return (
    <button type="button" class={newRole} onClick={() => props.onClick()}>
      {props.children}
    </button>
  );
}

/**
 * Role row: colour dot, name, trailing counter
 */
export function RoleRow(
  props: {
    colour?: string | null;
    name: JSX.Element;
    trailing?: JSX.Element;
    selected: boolean;
    onClick: () => void;
    /** props for a drag handle shown left of the row on hover */
    dragHandle?: Record<string, unknown>;
  } & Omit<JSX.HTMLAttributes<HTMLDivElement>, "onClick">,
) {
  const [local, rest] = splitProps(props, [
    "colour",
    "name",
    "trailing",
    "selected",
    "onClick",
    "dragHandle",
  ]);
  const { t } = useLingui();

  return (
    <div class={`${roleRowWrap} ${phoneRow}`} data-row="flush" {...rest}>
      <Show when={local.dragHandle}>
        <span
          class={dragHandle}
          title={t`Drag to reorder`}
          {...local.dragHandle}
        >
          <Symbol size={18}>drag_indicator</Symbol>
        </span>
      </Show>
      <button
        type="button"
        class={roleRow}
        aria-pressed={local.selected}
        onClick={() => local.onClick()}
      >
        <span
          class={roleDot}
          data-empty={!local.colour}
          style={{ background: local.colour ?? undefined }}
        />
        <span class={roleName}>{local.name}</span>
        <Show when={local.trailing !== undefined}>
          <span class={roleTrailing}>{local.trailing}</span>
        </Show>
      </button>
    </div>
  );
}

/**
 * Labelled field that isn't a <label> (for groups of buttons)
 */
export function FieldGroup(props: {
  label: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <div role="group" class={fieldGroup}>
      <span>{props.label}</span>
      {props.children}
    </div>
  );
}

export const textInput = css({
  height: "40px",
  padding: "0 12px",
  borderRadius: "8px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  background: "var(--md-sys-color-surface-container-lowest)",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  fontSize: "14px",
  outline: 0,
  minWidth: 0,
  "&:focus-visible": {
    borderColor:
      "color-mix(in srgb, var(--md-sys-color-primary) 45%, var(--md-sys-color-outline-variant))",
  },
  _phone: { height: "44px", borderRadius: "10px", fontSize: "15px" },
});

/**
 * Role colours offered as swatches; stored as literal hex on the role
 */
export const ROLE_SWATCHES = [
  "#f5b544",
  "#8fb7e8",
  "#46c46e",
  "#c7a4e8",
  "#f05252",
  "#7e838d",
];

/**
 * Six swatches, then a custom colour and "no colour"
 */
export function ColourSwatches(props: {
  colour: string | null;
  onChange: (colour: string | null) => void;
}) {
  const { t } = useLingui();

  const current = () => props.colour?.toLowerCase() ?? null;
  const isCustom = () => !!current() && !ROLE_SWATCHES.includes(current()!);

  return (
    <div class={swatches}>
      <For each={ROLE_SWATCHES}>
        {(colour) => (
          <button
            type="button"
            class={swatch}
            aria-label={t`Set role colour to ${colour}`}
            aria-pressed={current() === colour}
            style={{ background: colour }}
            onClick={() => props.onChange(colour)}
          />
        )}
      </For>
      <span
        class={swatch}
        data-custom
        aria-pressed={isCustom()}
        title={t`Custom colour`}
        style={{ background: isCustom() ? props.colour! : undefined }}
      >
        {/* the input covers the swatch so opening the browser's picker is a
            real click on it */}
        <input
          type="color"
          aria-label={t`Custom colour`}
          value={
            /^#[0-9a-f]{6}$/i.test(props.colour ?? "")
              ? props.colour!
              : "#ffffff"
          }
          onInput={(event) => props.onChange(event.currentTarget.value)}
        />
      </span>
      <button
        type="button"
        class={swatch}
        data-none
        aria-label={t`No colour`}
        title={t`No colour`}
        aria-pressed={current() === null}
        onClick={() => props.onChange(null)}
      />
    </div>
  );
}

/**
 * Section heading inside the permission list
 */
export function PermissionHeading(props: { children: JSX.Element }) {
  return <h2 class={permissionHeading}>{props.children}</h2>;
}

export type PermissionState = "allow" | "neutral" | "deny";

/**
 * Permission row from the mockup
 *
 * - switch: on = allow, off = neutral
 * - role: as switch, plus a deny toggle that shows on hover or when set
 * - override: allow / inherit / deny, for channel overrides
 */
export function PermissionRow(props: {
  name: string;
  title: string;
  description: string;
  value: PermissionState;
  mode: "switch" | "role" | "override";
  disabled?: boolean;
  onChange: (value: PermissionState) => void;
}) {
  const { t } = useLingui();

  return (
    <div
      class={`${permissionRow} ${phoneRow}`}
      data-row="flush"
      data-disabled={props.disabled}
    >
      <Switch
        fallback={
          <>
            <button
              type="button"
              role="switch"
              name={props.name}
              class={permissionButton}
              aria-checked={props.value === "allow"}
              disabled={props.disabled}
              onClick={() =>
                props.onChange(props.value === "allow" ? "neutral" : "allow")
              }
            >
              <PermissionText
                title={props.title}
                description={props.description}
              />
              <Show when={props.mode === "role"}>
                <span class={denySpacer} />
              </Show>
              <span class={track} data-on={props.value === "allow"}>
                <span class={knob} />
              </span>
            </button>
            <Show when={props.mode === "role"}>
              <button
                type="button"
                class={denyButton}
                aria-pressed={props.value === "deny"}
                aria-label={t`Deny`}
                title={t`Deny`}
                disabled={props.disabled}
                onClick={() =>
                  props.onChange(props.value === "deny" ? "neutral" : "deny")
                }
              >
                <Symbol size={18}>block</Symbol>
              </button>
            </Show>
          </>
        }
      >
        <Match when={props.mode === "override"}>
          <div class={permissionButton} data-static>
            <PermissionText
              title={props.title}
              description={props.description}
            />
            <OverrideControl
              value={props.value}
              disabled={props.disabled}
              onChange={props.onChange}
            />
          </div>
        </Match>
      </Switch>
    </div>
  );
}

function PermissionText(props: { title: string; description: string }) {
  return (
    <span class={permissionText}>
      <span class={permissionTitle}>{props.title}</span>
      <Show when={props.description}>
        <span class={permissionDescription}>{props.description}</span>
      </Show>
    </span>
  );
}

/**
 * Allow / inherit / deny segmented control
 */
function OverrideControl(props: {
  value: PermissionState;
  disabled?: boolean;
  onChange: (value: PermissionState) => void;
}) {
  const { t } = useLingui();

  const options: { value: PermissionState; icon: string; label: string }[] = [
    { value: "allow", icon: "check", label: t`Allow` },
    { value: "neutral", icon: "remove", label: t`Neutral` },
    { value: "deny", icon: "close", label: t`Deny` },
  ];

  return (
    <div role="radiogroup" class={segmented} aria-disabled={props.disabled}>
      <For each={options}>
        {(option) => (
          <button
            type="button"
            role="radio"
            class={segment}
            data-value={option.value}
            aria-checked={props.value === option.value}
            aria-label={option.label}
            title={option.label}
            disabled={props.disabled}
            onClick={() => props.onChange(option.value)}
          >
            <Symbol size={16}>{option.icon}</Symbol>
          </button>
        )}
      </For>
    </div>
  );
}

/**
 * Floating "unsaved changes" bar
 */
export function UnsavedBar(props: {
  pending: boolean;
  canSave: boolean;
  saveLabel?: string;
  /** stretch left over the 240px list column, as in the mockup */
  span?: boolean;
  onReset: () => void;
  onSave: () => void;
}) {
  const { t } = useLingui();

  return (
    <div role="status" class={unsavedBar} data-span={props.span}>
      <span class={unsavedText}>
        <Trans>You have unsaved changes</Trans>
      </span>
      <button
        type="button"
        class={`${ghostButton} ${unsavedButton}`}
        disabled={props.pending}
        onClick={() => props.onReset()}
      >
        <Trans>Reset</Trans>
      </button>
      <button
        type="button"
        class={`${primaryButton} ${unsavedButton}`}
        disabled={props.pending || !props.canSave}
        onClick={() => props.onSave()}
      >
        {props.pending ? t`Saving…` : (props.saveLabel ?? t`Save`)}
      </button>
    </div>
  );
}

/** 36px text button, as "Reset" in the unsaved bar */
export const ghostButton = css({
  height: "36px",
  padding: "0 14px",
  borderRadius: "8px",
  border: 0,
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  fontSize: "14px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  "&:hover:not(:disabled)": {
    background: "var(--md-sys-color-surface-container-highest)",
  },
  "&:disabled": { opacity: 0.5, cursor: "default" },
  "&[data-danger=true]": { color: "var(--md-sys-color-error)" },
});

/** 36px amber button, as "Save" in the unsaved bar */
export const primaryButton = css({
  height: "36px",
  padding: "0 16px",
  borderRadius: "8px",
  border: 0,
  background: "var(--md-sys-color-primary)",
  color: "var(--md-sys-color-on-primary)",
  fontFamily: "inherit",
  fontSize: "14px",
  fontWeight: 600,
  cursor: "pointer",
  "&:hover:not(:disabled)": {
    background: "var(--md-sys-color-primary-fixed)",
  },
  "&:disabled": { opacity: 0.5, cursor: "default" },
});

const newRole = css({
  height: "38px",
  marginBottom: "6px",
  borderRadius: "8px",
  border: "1px dashed #3a3d44",
  background: "transparent",
  color: "var(--md-sys-color-on-surface-variant)",
  fontFamily: "inherit",
  fontSize: "13px",
  cursor: "pointer",
  "&:hover": {
    color: "var(--md-sys-color-on-surface)",
    borderColor: "var(--md-sys-color-outline)",
  },
  _phone: {
    height: "44px",
    marginBottom: "8px",
    borderRadius: "10px",
    fontSize: "15px",
  },
});

const roleRowWrap = css({
  position: "relative",
  "&:hover > [aria-label=drag-handle], & > [aria-label=drag-handle]:focus-visible":
    { opacity: 1 },
  // zz: phone: the draggable roles and "All members" make one card, though
  // the drop zone splits them into two runs of rows
  _phone: {
    "&:has(> button[aria-pressed=true])": {
      background: "var(--md-sys-color-surface-container-highest)",
    },
    // [data-row] again to outweigh phoneRow's first-of-run corners;
    // panda only types selectors that start or end with "&"
    // @ts-expect-error parent selector
    "[data-drop-zone]:has(> [data-row]) + &[data-row]": {
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
    },
  },
});

const dragHandle = css({
  position: "absolute",
  left: "-24px",
  top: "50%",
  transform: "translateY(-50%)",
  display: "flex",
  color: "var(--md-sys-color-outline)",
  cursor: "grab",
  opacity: 0,
  transition: "opacity var(--transitions-fast)",
  _tablet: { display: "none" },
});

const roleRow = css({
  width: "100%",
  height: "40px",
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "0 12px",
  borderRadius: "8px",
  border: 0,
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  fontSize: "14px",
  textAlign: "left",
  cursor: "pointer",
  "&:hover": {
    background:
      "color-mix(in srgb, var(--md-sys-color-surface-container-highest) 60%, transparent)",
  },
  "&[aria-pressed=true]": {
    background: "var(--md-sys-color-surface-container-highest)",
  },
  // zz: phone: a 52px card row; the wrap draws the card
  _phone: {
    height: "52px",
    gap: "12px",
    padding: 0,
    borderRadius: 0,
    fontSize: "15px",
    "&:hover": { background: "transparent" },
    "&[aria-pressed=true]": { background: "transparent" },
  },
});

const roleDot = css({
  width: "10px",
  height: "10px",
  flexShrink: 0,
  borderRadius: "50%",
  boxSizing: "border-box",
  "&[data-empty=true]": {
    border: "1.5px dashed var(--md-sys-color-outline)",
  },
});

const roleName = css({
  minWidth: 0,
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
});

const roleTrailing = css({
  marginLeft: "auto",
  flexShrink: 0,
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
});

const fieldGroup = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const swatches = css({
  minHeight: "40px",
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "8px",
});

const swatch = css({
  position: "relative",
  width: "28px",
  height: "28px",
  flexShrink: 0,
  padding: 0,
  borderRadius: "50%",
  border: 0,
  boxSizing: "border-box",
  cursor: "pointer",
  "&[aria-pressed=true]": {
    boxShadow:
      "0 0 0 2px var(--md-sys-color-surface-container-high), 0 0 0 4px var(--md-sys-color-on-surface)",
  },
  _focusVisible: {
    outline: "2px solid var(--md-sys-color-primary)",
    outlineOffset: "4px",
  },
  "&:has(input:focus-visible)": {
    outline: "2px solid var(--md-sys-color-primary)",
    outlineOffset: "4px",
  },
  "&[data-custom]": {
    background:
      "conic-gradient(#f05252, #f5b544, #46c46e, #8fb7e8, #c7a4e8, #f05252)",
  },
  "&[data-none]": {
    background: "transparent",
    border: "1.5px dashed var(--md-sys-color-outline)",
  },
  "& > input": {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    padding: 0,
    border: "none",
    opacity: 0,
    cursor: "pointer",
  },
});

const permissionHeading = css({
  margin: "0 0 6px",
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--md-sys-color-on-surface-variant)",
  "&:not(:first-child)": { marginTop: "26px" },
  // zz: MobileSettings mockup group title over a card of rows
  _phone: {
    margin: "0 4px 8px",
    "&:not(:first-child)": { marginTop: "22px" },
  },
});

const permissionRow = css({
  position: "relative",
  borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
  "&:hover > button[aria-pressed], &:focus-within > button[aria-pressed]": {
    opacity: 1,
  },
  "&[data-disabled=true]": { opacity: 0.5 },
});

const permissionButton = css({
  width: "100%",
  display: "flex",
  alignItems: "center",
  gap: "16px",
  padding: "11px 0",
  border: 0,
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  textAlign: "left",
  fontFamily: "inherit",
  // mockup rows use the browser's normal line height
  lineHeight: "normal",
  cursor: "pointer",
  "&:disabled, &[data-static]": { cursor: "default" },
  _phone: { gap: "14px", minHeight: "60px", paddingBlock: "8px" },
});

const permissionText = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  flexGrow: 1,
  minWidth: 0,
});

const permissionTitle = css({
  fontSize: "14px",
  fontWeight: 500,
  _phone: { fontSize: "15px", fontWeight: 400 },
});

const permissionDescription = css({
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

/** keeps room in the row for the absolutely placed deny toggle */
const denySpacer = css({
  width: "28px",
  flexShrink: 0,
  _phone: { width: "32px" },
});

const denyButton = css({
  position: "absolute",
  // track (40px) + gap (16px)
  right: "56px",
  top: "50%",
  transform: "translateY(-50%)",
  width: "28px",
  height: "28px",
  display: "grid",
  placeItems: "center",
  padding: 0,
  borderRadius: "8px",
  border: 0,
  background: "transparent",
  color: "var(--md-sys-color-outline)",
  cursor: "pointer",
  opacity: 0,
  transition: "opacity var(--transitions-fast)",
  "&:hover:not(:disabled)": {
    color: "var(--md-sys-color-error)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
  "&[aria-pressed=true]": {
    opacity: 1,
    color: "var(--md-sys-color-error)",
    background: "var(--md-sys-color-error-container)",
  },
  "&:disabled": { cursor: "default" },
  "@media (hover: none)": { opacity: 1 },
  // phone: row padding (14px) + track (48px) + gap (14px)
  _phone: { right: "76px", width: "32px", height: "32px" },
});

const segmented = css({
  flexShrink: 0,
  display: "inline-flex",
  gap: "2px",
  padding: "2px",
  borderRadius: "8px",
  border: "1px solid #3a3d44",
  background: "var(--md-sys-color-surface-container-lowest)",
  _phone: { borderRadius: "10px" },
});

const segment = css({
  width: "30px",
  height: "24px",
  // zz: phone: bigger touch targets
  _phone: { width: "36px", height: "32px", borderRadius: "8px" },
  display: "grid",
  placeItems: "center",
  padding: 0,
  borderRadius: "6px",
  border: 0,
  background: "transparent",
  color: "var(--md-sys-color-outline)",
  cursor: "pointer",
  "&:hover:not(:disabled)": { color: "var(--md-sys-color-on-surface)" },
  "&:disabled": { cursor: "default" },
  "&[aria-checked=true][data-value=allow]": {
    background: "var(--md-sys-color-primary)",
    color: "var(--md-sys-color-on-primary)",
  },
  "&[aria-checked=true][data-value=neutral]": {
    background: "var(--md-sys-color-surface-container-highest)",
    color: "var(--md-sys-color-on-surface)",
  },
  "&[aria-checked=true][data-value=deny]": {
    background: "var(--md-sys-color-error)",
    color: "var(--md-sys-color-on-error)",
  },
});

const unsavedBar = css({
  position: "sticky",
  bottom: "24px",
  zIndex: 2,
  marginTop: "24px",
  maxWidth: "944px",
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "10px 10px 10px 16px",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container-lowest)",
  border: "1px solid #2f3238",
  boxShadow: "0 16px 40px rgba(0, 0, 0, 0.5)",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface)",
  "&[data-span=true]": { marginInlineStart: "-264px" },
  _tablet: { "&[data-span=true]": { marginInlineStart: "0px" } },
  // zz: phone: full width over the bottom inset, 13px text that wraps
  _phone: {
    bottom: "calc(12px + var(--inset-bottom))",
    marginTop: "16px",
    gap: "6px",
    padding: "8px 8px 8px 14px",
    borderRadius: "14px",
    fontSize: "13px",
  },
});

const unsavedText = css({ flexGrow: 1, minWidth: 0 });

// zz: phone: unsaved bar buttons stay on one line
const unsavedButton = css({
  _phone: { flexShrink: 0, height: "40px", borderRadius: "10px" },
});

/* ------------------------------------------------------------------ */
/* zz: rows and fields for the other server settings pages            */
/* ------------------------------------------------------------------ */

/**
 * List row with a 32px picture (emoji, avatar): 52px tall, same
 * divider and text as the ListRow of the user settings
 */
export function EntityRow(props: {
  media: JSX.Element;
  title: JSX.Element;
  description?: JSX.Element;
  trailing?: JSX.Element;
}) {
  return (
    <div class={`${entityRow} ${phoneRow}`} data-row>
      <span class={entityMedia}>{props.media}</span>
      <span class={entityText}>
        <span class={entityTitle}>{props.title}</span>
        <Show when={props.description}>
          <span class={entityDescription}>{props.description}</span>
        </Show>
      </span>
      <Show when={props.trailing}>
        <span class={entityTrailing}>{props.trailing}</span>
      </Show>
    </div>
  );
}

/** multi-line text field, same box as the 40px text inputs */
export function TextArea(
  props: JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  return <textarea {...props} class={textArea} />;
}

/** label over a control that isn't a single input (file pickers) */
export const fieldLabel = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const entityRow = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minHeight: "52px",
  boxSizing: "border-box",
  padding: "10px 0",
  borderBottom: "1px solid var(--md-sys-color-surface-container-highest)",
  color: "var(--md-sys-color-on-surface)",
  lineHeight: "normal",
});

const entityMedia = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: "32px",
  height: "32px",
  "& > img": { width: "32px", height: "32px", objectFit: "contain" },
});

const entityText = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  flexGrow: 1,
  minWidth: 0,
});

const entityTitle = css({
  fontSize: "14px",
  fontWeight: 500,
  _phone: { fontSize: "15px", fontWeight: 400 },
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const entityDescription = css({
  display: "flex",
  alignItems: "center",
  gap: "6px",
  minWidth: 0,
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const entityTrailing = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  flexShrink: 0,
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
  lineHeight: 1.45,
  outline: 0,
  resize: "vertical",
  _phone: { borderRadius: "10px", fontSize: "15px" },
  "&:focus-visible": {
    borderColor:
      "color-mix(in srgb, var(--md-sys-color-primary) 45%, var(--md-sys-color-outline-variant))",
  },
  "&:disabled": { opacity: 0.5 },
});
