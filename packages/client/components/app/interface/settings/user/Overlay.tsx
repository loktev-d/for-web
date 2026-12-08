import { createSignal, For, JSX, onCleanup, onMount, Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";

import {
  ActionButton,
  FieldGroup,
  ListRow,
  RangeField,
  Segmented,
  SettingsPage,
  SettingsSection,
  SwitchRow,
} from "./voice/controls";

type Config = NonNullable<ReturnType<typeof window.desktopConfig.get>>;

/**
 * "CommandOrControl+Shift+`" as people read it: "Ctrl + Shift + `"
 * (same as for-desktop src/native/overlay)
 */
export function hotkeyLabel(accelerator: string) {
  return accelerator
    .split(/\+(?!$)/)
    .map((key) => key.replace(/^(CommandOrControl|CmdOrCtrl|Control)$/, "Ctrl"))
    .join(" + ");
}

// KeyboardEvent.code -> Electron accelerator key
const CODES: Record<string, string> = {
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Space: "Space",
  Tab: "Tab",
  Insert: "Insert",
  Delete: "Delete",
  Home: "Home",
  End: "End",
  PageUp: "PageUp",
  PageDown: "PageDown",
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
};

/**
 * The accelerator of a key press: a key with Ctrl, Alt or Shift, or an F key
 * alone (a bare letter would be taken from every other app)
 */
function accelerator(e: KeyboardEvent): string | undefined {
  let key: string | undefined;
  if (/^Key[A-Z]$/.test(e.code)) key = e.code.slice(3);
  else if (/^Digit[0-9]$/.test(e.code)) key = e.code.slice(5);
  else if (/^Numpad[0-9]$/.test(e.code)) key = `num${e.code.slice(6)}`;
  else if (/^F([1-9]|1[0-9]|2[0-4])$/.test(e.code)) key = e.code;
  else key = CODES[e.code];
  if (!key) return;

  const modifiers = [
    e.ctrlKey && "Ctrl",
    e.altKey && "Alt",
    e.shiftKey && "Shift",
  ].filter(Boolean) as string[];
  if (!modifiers.length && !/^F[0-9]+$/.test(key)) return;
  return [...modifiers, key].join("+");
}

/**
 * zz: Stoyak's in-game overlay (GameOverlaySettings mockup)
 */
export default function OverlaySettings() {
  const { t } = useLingui();
  const [config, setConfig] = createSignal<Config>(window.desktopConfig.get()!);

  function set(next: Partial<Config>) {
    window.desktopConfig.set(next);
    setConfig((conf) => ({ ...conf, ...next }));
  }

  // the look may change from the overlay itself
  const refresh = () => setConfig(window.desktopConfig.get()!);
  onMount(() => window.addEventListener("focus", refresh));
  onCleanup(() => window.removeEventListener("focus", refresh));

  const opacity = () => config().overlayOpacity ?? 55;
  const hotkey = () => config().overlayHotkey ?? "Shift+`";

  // press the new hotkey
  const [recording, setRecording] = createSignal(false);
  function onKey(e: KeyboardEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") return stop();
    const next = accelerator(e);
    if (next) {
      set({ overlayHotkey: next });
      stop();
    }
  }
  function start() {
    setRecording(true);
    window.addEventListener("keydown", onKey, true);
  }
  function stop() {
    setRecording(false);
    window.removeEventListener("keydown", onKey, true);
  }
  onCleanup(stop);

  return (
    <SettingsPage>
      <section class={switches}>
        <SwitchRow
          title={<Trans>Overlay in games</Trans>}
          description={
            <Trans>
              Who is in the call and who is talking, over the game. Nothing is
              injected into the game.
            </Trans>
          }
          checked={!!config().overlay}
          onChange={(overlay) => set({ overlay })}
        />
        <SwitchRow
          title={<Trans>Without a game too</Trans>}
          description={
            <Trans>
              Show it in every call, for games Stoyak does not recognise
            </Trans>
          }
          checked={!!config().overlayWithoutGame}
          onChange={(overlayWithoutGame) => set({ overlayWithoutGame })}
        />
      </section>

      <SettingsSection title={<Trans>Look</Trans>}>
        <div class={look}>
          <div class={fields}>
            <FieldGroup label={<Trans>Members</Trans>}>
              <Segmented
                label={t`Members`}
                value={config().overlaySpeakingOnly ? "speaking" : "all"}
                options={[
                  { value: "all", title: <Trans>Everyone</Trans> },
                  { value: "speaking", title: <Trans>Only talking</Trans> },
                ]}
                onChange={(value) =>
                  set({ overlaySpeakingOnly: value === "speaking" })
                }
              />
            </FieldGroup>
            <FieldGroup label={<Trans>Names</Trans>}>
              <Segmented
                label={t`Names`}
                value={config().overlayNames ?? "always"}
                options={[
                  { value: "always", title: <Trans>Always</Trans> },
                  { value: "speaking", title: <Trans>When talking</Trans> },
                  { value: "never", title: <Trans>Never</Trans> },
                ]}
                onChange={(overlayNames) => set({ overlayNames })}
              />
            </FieldGroup>
            <FieldGroup label={<Trans>Avatar size</Trans>}>
              <Segmented
                label={t`Avatar size`}
                value={config().overlayAvatarSize ?? "large"}
                options={[
                  { value: "large", title: <Trans>Large</Trans> },
                  { value: "small", title: <Trans>Small</Trans> },
                ]}
                onChange={(overlayAvatarSize) => set({ overlayAvatarSize })}
              />
            </FieldGroup>
            <FieldGroup
              label={
                <span class={valueLabel}>
                  <Trans>Opacity</Trans>
                  <b>{opacity()}%</b>
                </span>
              }
            >
              <RangeField
                value={opacity()}
                min={20}
                max={100}
                step={5}
                format={(value) => `${value}%`}
                onInput={(overlayOpacity) => set({ overlayOpacity })}
              />
            </FieldGroup>
          </div>
          <Preview config={config()} />
        </div>
      </SettingsSection>

      <SettingsSection list title={<Trans>Controls</Trans>}>
        <ListRow
          title={<Trans>Overlay hotkey</Trans>}
          description={
            <Trans>Makes the overlay clickable: move it, mute, deafen</Trans>
          }
          trailing={
            <span class={hotkeyRow}>
              <Show
                when={!recording()}
                fallback={
                  <span class={pressHint}>
                    <Trans>Press the keys…</Trans>
                  </span>
                }
              >
                <kbd class={kbd}>{hotkeyLabel(hotkey())}</kbd>
              </Show>
              <ActionButton
                size="sm"
                onClick={() => (recording() ? stop() : start())}
              >
                {recording() ? <Trans>Cancel</Trans> : <Trans>Change</Trans>}
              </ActionButton>
            </span>
          }
        />
        <ListRow
          title={<Trans>Position</Trans>}
          description={
            config().overlayPosition ? (
              <Trans>Moved by hand</Trans>
            ) : (
              <Trans>Left edge, a third of the way down</Trans>
            )
          }
          trailing={
            <ActionButton
              size="sm"
              disabled={!config().overlayPosition}
              onClick={() => set({ overlayPosition: null })}
            >
              <Trans>Reset</Trans>
            </ActionButton>
          }
        />
      </SettingsSection>
    </SettingsPage>
  );
}

/**
 * The overlay over a bit of map, as it will look with these settings
 */
function Preview(props: { config: Config }) {
  const { t } = useLingui();
  const client = useClient();
  const me = () => client()?.user;

  const people = (): {
    name: string;
    avatar?: string;
    colour: string;
    speaking?: boolean;
    muted?: boolean;
    live?: boolean;
  }[] => [
    {
      name: me()?.displayName ?? t`You`,
      avatar: me()?.avatarURL,
      colour: "#c7a4e8",
      speaking: true,
      live: true,
    },
    { name: t`Friend`, colour: "#8fb7e8", muted: true },
    { name: t`Another friend`, colour: "#9fd6b0" },
  ];

  const silent = () => (props.config.overlayOpacity ?? 55) / 100;
  const small = () => props.config.overlayAvatarSize === "small";
  const names = () => props.config.overlayNames ?? "always";

  return (
    <div class={preview} aria-hidden="true">
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 260 300"
        preserveAspectRatio="none"
        class={map}
      >
        <path d="M0 0 H260 V90 L170 120 L70 80 L0 105 Z" fill="#1d3042" />
        <path
          d="M0 210 L105 185 L195 240 L260 220 V300 H0 Z"
          fill="#6b4b3a"
          stroke="#0e1410"
          stroke-width="2"
        />
        <path
          d="M105 185 L170 120 L260 150 V220 L195 240 Z"
          fill="#5b4a6a"
          stroke="#0e1410"
          stroke-width="2"
        />
      </svg>
      <div class={overlayList} data-small={small()}>
        <span class={head} style={{ opacity: silent() }}>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#46c46e"
            stroke-width="2.6"
            stroke-linecap="round"
          >
            <path d="M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16" />
          </svg>
          <Trans>General</Trans>
        </span>
        <For
          each={people().filter(
            (person) => !props.config.overlaySpeakingOnly || person.speaking,
          )}
        >
          {(person) => {
            const showName = () =>
              names() === "always" ||
              (names() === "speaking" && !!person.speaking);
            return (
              <div
                class={row}
                data-speaking={!!person.speaking}
                style={{
                  opacity: person.speaking
                    ? Math.min(1, silent() + 0.3)
                    : silent(),
                }}
              >
                <Show
                  when={person.avatar}
                  fallback={
                    <span
                      class={avatar}
                      style={{ background: person.colour }}
                    />
                  }
                >
                  <img class={avatar} src={person.avatar} alt="" />
                </Show>
                <Show when={showName() || person.muted || person.live}>
                  <span class={chip}>
                    <Show when={showName()}>{person.name}</Show>
                    <Show when={person.muted}>
                      <MicOff />
                    </Show>
                    <Show when={person.live}>
                      <span class={live}>LIVE</span>
                    </Show>
                  </span>
                </Show>
              </div>
            );
          }}
        </For>
      </div>
    </div>
  );
}

function MicOff(): JSX.Element {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#f05252"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.9-.7M19 11a7 7 0 0 1-1.2 3.9M5 11a7 7 0 0 0 11 5.7M12 19v3M3 3l18 18" />
    </svg>
  );
}

const switches = css({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  _phone: { gap: 0 },
});

const look = css({
  display: "flex",
  gap: "24px",
  alignItems: "flex-start",
  _phone: { flexDirection: "column", alignItems: "stretch" },
});

const fields = css({
  flex: "1 1 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "14px",
});

const valueLabel = css({
  display: "flex",
  justifyContent: "space-between",
  "& b": { color: "var(--md-sys-color-on-surface)", fontWeight: 600 },
});

const preview = css({
  position: "relative",
  flexShrink: 0,
  width: "260px",
  height: "300px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#4d5a3c",
  fontFamily: "inherit",
  _phone: { width: "100%" },
});

const map = css({ position: "absolute", inset: 0 });

const overlayList = css({
  position: "absolute",
  left: "16px",
  top: "88px",
  display: "flex",
  flexDirection: "column",
  gap: "10px",
  "--av": "28px",
  "--chip": "26px",
  "--chip-font": "13px",
  "&[data-small=true]": {
    "--av": "20px",
    "--chip": "22px",
    "--chip-font": "12px",
  },
});

const head = css({
  display: "flex",
  alignItems: "center",
  gap: "6px",
  height: "22px",
  padding: "0 8px",
  borderRadius: "6px",
  background: "rgba(11,12,14,0.72)",
  width: "max-content",
  fontSize: "11px",
  fontWeight: 600,
  color: "#a9adb6",
});

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
});

const avatar = css({
  display: "block",
  flexShrink: 0,
  width: "var(--av)",
  height: "var(--av)",
  borderRadius: "50%",
  objectFit: "cover",
  boxShadow: "0 0 0 2px #0b0c0e",
  "[data-speaking=true] > &": {
    boxShadow: "0 0 0 2px #0b0c0e, 0 0 0 4px #46c46e",
  },
});

const chip = css({
  height: "var(--chip)",
  display: "flex",
  alignItems: "center",
  gap: "6px",
  padding: "0 9px",
  borderRadius: "7px",
  background: "rgba(11,12,14,0.72)",
  fontSize: "var(--chip-font)",
  fontWeight: 500,
  color: "#b4b8c0",
  whiteSpace: "nowrap",
  "[data-speaking=true] > &": {
    background: "rgba(11,12,14,0.82)",
    fontWeight: 600,
    color: "#fff",
  },
});

const live = css({
  fontSize: "9px",
  fontWeight: 700,
  letterSpacing: "0.04em",
  color: "#fff",
  background: "#e5484d",
  padding: "2px 5px",
  borderRadius: "4px",
});

const hotkeyRow = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
});

const kbd = css({
  fontFamily: "var(--fonts-monospace, monospace)",
  fontSize: "12px",
  padding: "2px 6px",
  borderRadius: "4px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  color: "var(--md-sys-color-on-surface)",
  whiteSpace: "nowrap",
});

const pressHint = css({
  fontSize: "13px",
  color: "var(--md-sys-color-primary)",
});
