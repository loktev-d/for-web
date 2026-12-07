import { useFloating } from "solid-floating-ui";
import {
  Accessor,
  For,
  Match,
  Show,
  Switch,
  createEffect,
  createSignal,
  on,
  onCleanup,
  onMount,
} from "solid-js";
import { Portal } from "solid-js/web";
import { Motion, Presence } from "solid-motionone";

import { autoUpdate, offset, shift } from "@floating-ui/dom";
import { Trans, useLingui } from "@lingui/solid/macro";
import { API } from "@stoat/lib";
import { css, cva } from "styled-system/css";

import { useUser } from "@revolt/client";
import { useModals } from "@revolt/modal";
import { useState } from "@revolt/state";
import { Symbol } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";

interface Props {
  anchor: Accessor<HTMLElement | undefined>;
  /**
   * zz: where to open relative to the anchor (sidebar panel opens upwards)
   */
  placement?: "right-start" | "top-start" | "bottom-start";
}

/**
 * User menu attached to the server list
 */
export function UserMenu(props: Props) {
  const { t } = useLingui();
  const { openModal } = useModals();
  const user = useUser();
  const state = useState();

  const [show, setShow] = createSignal(false);
  const [ref, setRef] = createSignal<HTMLDivElement>();

  const position = useFloating(() => props.anchor(), ref, {
    placement: props.placement ?? "right-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(5), shift()],
  });

  function toggle() {
    setShow((v) => !v);
  }

  function close() {
    setShow(false);
  }

  function onMouseDown(event: MouseEvent) {
    const target = event.target as Node;
    // Ignore clicks on the anchor (avatar) — the click handler on the anchor
    // will toggle the menu. Ignore clicks inside the menu itself too.
    if (props.anchor()?.contains(target)) return;
    if (ref()?.contains(target)) return;
    close();
  }

  onMount(() => document.addEventListener("pointerdown", onMouseDown));
  onCleanup(() => document.removeEventListener("pointerdown", onMouseDown));

  createEffect(
    on(
      () => props.anchor(),
      (anchor) => {
        if (anchor) {
          anchor.addEventListener("click", toggle);
          onCleanup(() => anchor.removeEventListener("click", toggle));
        }
      },
    ),
  );

  const setPresence = (presence: API.Presence) => {
    user()?.edit({ status: { presence } });
    close();
  };

  function copyId() {
    navigator.clipboard.writeText(user()!.id);
    close();
  }

  // zz: StatusMenu mockup: the status text is edited right in the menu
  const [editing, setEditing] = createSignal(false);
  const [draft, setDraft] = createSignal("");
  createEffect(on(show, (open) => !open && setEditing(false)));

  function startEditing() {
    setDraft(user()?.status?.text ?? "");
    setEditing(true);
  }

  function saveStatus() {
    const text = draft().trim();
    user()?.edit(text ? { status: { text } } : { remove: ["StatusText"] });
    setEditing(false);
  }

  const presets = () => [t`In a call`, t`Gaming`, t`Back soon`, t`Sleeping`];

  const statuses = (): {
    presence: API.Presence;
    label: string;
    hint?: string;
  }[] => [
    { presence: "Online", label: t`Online` },
    { presence: "Idle", label: t`Idle` },
    {
      presence: "Focus",
      label: t`Focus`,
      hint: t`Only mentions will notify you`,
    },
    {
      presence: "Busy",
      label: t`Do Not Disturb`,
      hint: t`You will not receive any notifications`,
    },
    {
      presence: "Invisible",
      label: t`Invisible`,
      hint: t`You appear offline to everyone`,
    },
  ];

  const current = () => user()?.status?.presence ?? "Online";
  const headline = () =>
    user()?.status?.text ||
    statuses().find((s) => s.presence === current())?.label;

  return (
    <Portal mount={document.getElementById("floating")!}>
      <div
        ref={setRef}
        style={{
          position: position.strategy,
          top: `${position.y ?? 0}px`,
          left: `${position.x ?? 0}px`,
          "z-index": 10,
        }}
      >
        {/* zz: the position lives on this wrapper: a style change on Motion
            itself (the menu grows while editing, so it moves) restarts the
            animation from `initial` and leaves the menu invisible */}
        <Presence>
          <Show when={show()}>
            <Motion
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, easing: [0.2, 0.8, 0.2, 1] }}
            >
              <div
                class={menu}
                role="menu"
                aria-label={t`Status and account`}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    if (editing()) setEditing(false);
                    else close();
                  }
                }}
              >
                <div class={header}>
                  <PresenceAvatar
                    size={44}
                    src={user()?.animatedAvatarURL}
                    fallback={user()?.username}
                    presence={user()?.presence}
                    dot={12}
                    dotBorder={3}
                    dotOffset={-2}
                  />
                  <div class={who}>
                    <span class={name}>{user()?.displayName}</span>
                    <span class={tag}>
                      {user()?.username}
                      <span class={faint}>#{user()?.discriminator}</span>
                    </span>
                    <span class={line}>{headline()}</span>
                  </div>
                </div>

                <div class={divider} />

                <For each={statuses()}>
                  {(status) => (
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={current() === status.presence}
                      class={item({ checked: current() === status.presence })}
                      onClick={() => setPresence(status.presence)}
                    >
                      <span
                        class={dot}
                        style={{
                          background: `var(--brand-presence-${status.presence.toLowerCase()})`,
                        }}
                      />
                      <span class={itemText}>
                        <span>{status.label}</span>
                        <Show when={status.hint}>
                          <span class={hint}>{status.hint}</span>
                        </Show>
                      </span>
                      <Show when={current() === status.presence}>
                        <Symbol
                          size={18}
                          flexShrink={0}
                          color="var(--md-sys-color-primary)"
                        >
                          check
                        </Symbol>
                      </Show>
                    </button>
                  )}
                </For>

                <div class={divider} />

                <Switch>
                  <Match when={editing()}>
                    <form
                      class={editor}
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveStatus();
                      }}
                    >
                      <label class={field}>
                        <Trans>Status</Trans>
                        <input
                          class={input}
                          value={draft()}
                          maxLength={128}
                          ref={(el) => setTimeout(() => el.focus())}
                          onInput={(e) => setDraft(e.currentTarget.value)}
                        />
                      </label>
                      <div class={chips}>
                        <For each={presets()}>
                          {(preset) => (
                            <button
                              type="button"
                              class={chip}
                              onClick={() => setDraft(preset)}
                            >
                              {preset}
                            </button>
                          )}
                        </For>
                      </div>
                      <div class={editorActions}>
                        <button
                          type="button"
                          class={textButton}
                          onClick={() => setEditing(false)}
                        >
                          <Trans>Cancel</Trans>
                        </button>
                        <button type="submit" class={saveButton}>
                          <Trans>Save</Trans>
                        </button>
                      </div>
                    </form>
                  </Match>
                  <Match when={user()?.status?.text}>
                    <div class={customRow}>
                      <Symbol
                        size={18}
                        flexShrink={0}
                        color="var(--md-sys-color-on-surface-variant)"
                      >
                        chat_bubble
                      </Symbol>
                      <button
                        type="button"
                        role="menuitem"
                        class={customText}
                        onClick={startEditing}
                      >
                        {user()!.status!.text}
                      </button>
                      <button
                        type="button"
                        class={clearButton}
                        aria-label={t`Clear status`}
                        onClick={() => user()?.edit({ remove: ["StatusText"] })}
                      >
                        <Symbol size={18}>close</Symbol>
                      </button>
                    </div>
                  </Match>
                  <Match when>
                    <button
                      type="button"
                      role="menuitem"
                      class={item({})}
                      onClick={startEditing}
                    >
                      <Symbol
                        size={18}
                        flexShrink={0}
                        color="var(--md-sys-color-on-surface-variant)"
                      >
                        chat_bubble
                      </Symbol>
                      <span class={itemText}>
                        <Trans>Set a status</Trans>
                      </span>
                    </button>
                  </Match>
                </Switch>

                <div class={divider} />

                <button
                  type="button"
                  role="menuitem"
                  class={item({ small: true })}
                  onClick={() => {
                    openModal({ type: "user_profile", user: user()! });
                    close();
                  }}
                >
                  <Symbol
                    size={18}
                    flexShrink={0}
                    color="var(--md-sys-color-on-surface-variant)"
                  >
                    person
                  </Symbol>
                  <Trans>Profile</Trans>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  class={item({ small: true })}
                  onClick={() => {
                    openModal({ type: "settings", config: "user" });
                    close();
                  }}
                >
                  <Symbol
                    size={18}
                    flexShrink={0}
                    color="var(--md-sys-color-on-surface-variant)"
                  >
                    settings
                  </Symbol>
                  <Trans>Settings</Trans>
                </button>
                <Show when={state.auth.hasMultiSession()}>
                  <button
                    type="button"
                    role="menuitem"
                    class={item({ small: true })}
                    onClick={() => {
                      openModal({ type: "swap_user" });
                      close();
                    }}
                  >
                    <Symbol
                      size={18}
                      flexShrink={0}
                      color="var(--md-sys-color-on-surface-variant)"
                    >
                      autorenew
                    </Symbol>
                    <Trans>Switch Accounts</Trans>
                  </button>
                </Show>
                <button
                  type="button"
                  role="menuitem"
                  class={item({ small: true })}
                  onClick={copyId}
                >
                  <Symbol
                    size={18}
                    flexShrink={0}
                    color="var(--md-sys-color-on-surface-variant)"
                  >
                    content_copy
                  </Symbol>
                  <Trans>Copy user ID</Trans>
                </button>
              </div>
            </Motion>
          </Show>
        </Presence>
      </div>
    </Portal>
  );
}

/**
 * zz: StatusMenu mockup: 300px, 6px in, radius 12, #1f2126 with a #2f3238
 * border, rows 40px (two lines with a hint), the chosen one #2a2d33 with an
 * amber check
 */
const menu = css({
  width: "300px",
  boxSizing: "border-box",
  padding: "6px",
  borderRadius: "12px",
  background: "#1f2126",
  border: "1px solid #2f3238",
  boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
  display: "flex",
  flexDirection: "column",
  gap: "1px",
  color: "var(--md-sys-color-on-surface)",
  fontSize: "14px",
});

const header = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "10px 10px 12px",
});

const who = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  minWidth: 0,
  "& > span": {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});

const name = css({ fontSize: "15px", fontWeight: 600 });

const tag = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const faint = css({ color: "var(--md-sys-color-outline)" });

const line = css({ fontSize: "12px" });

const divider = css({
  height: "1px",
  flexShrink: 0,
  margin: "4px",
  background: "#2f3238",
});

const item = cva({
  base: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    minHeight: "40px",
    padding: "6px 10px",
    boxSizing: "border-box",
    border: 0,
    borderRadius: "7px",
    cursor: "pointer",
    textAlign: "start",
    fontFamily: "inherit",
    fontSize: "14px",
    color: "inherit",
    background: "transparent",
    "&:hover": { background: "#2a2d33" },
    "&:focus-visible": {
      outline: "2px solid var(--md-sys-color-primary)",
      outlineOffset: "-2px",
    },
  },
  variants: {
    checked: { true: { background: "#2a2d33" } },
    small: { true: { minHeight: "36px", paddingBlock: 0 } },
  },
});

const dot = css({
  width: "10px",
  height: "10px",
  flexShrink: 0,
  borderRadius: "50%",
  marginInline: "4px",
});

const itemText = css({
  display: "flex",
  flexDirection: "column",
  gap: "1px",
  flexGrow: 1,
  minWidth: 0,
});

const hint = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const customRow = css({
  display: "flex",
  alignItems: "center",
  gap: "4px",
  height: "40px",
  padding: "0 4px 0 10px",
});

const customText = css({
  flexGrow: 1,
  minWidth: 0,
  height: "32px",
  marginInlineStart: "8px",
  padding: 0,
  border: 0,
  cursor: "pointer",
  textAlign: "start",
  fontFamily: "inherit",
  fontSize: "14px",
  color: "inherit",
  background: "transparent",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const clearButton = css({
  width: "32px",
  height: "32px",
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "7px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": { background: "#2a2d33" },
});

const editor = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  padding: "6px 6px 8px",
});

const field = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const input = css({
  height: "38px",
  boxSizing: "border-box",
  padding: "0 12px",
  borderRadius: "8px",
  border: "1px solid var(--md-sys-color-primary)",
  outline: 0,
  fontFamily: "inherit",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface)",
  background: "#121316",
});

const chips = css({ display: "flex", flexWrap: "wrap", gap: "6px" });

const chip = css({
  height: "28px",
  padding: "0 10px",
  border: 0,
  borderRadius: "14px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface)",
  background: "#2a2d33",
  "&:hover": { background: "#33363d" },
});

const editorActions = css({
  display: "flex",
  justifyContent: "flex-end",
  gap: "6px",
  marginTop: "2px",
});

const textButton = css({
  height: "32px",
  padding: "0 12px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": { background: "#2a2d33" },
});

const saveButton = css({
  height: "32px",
  padding: "0 14px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-primary)",
  background: "var(--md-sys-color-primary)",
});
