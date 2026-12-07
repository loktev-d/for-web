import { createEffect, createSignal, Match, Show, Switch } from "solid-js";
import { Motion, Presence } from "solid-motionone";

import { styled } from "styled-system/jsx";

import { useClientLifecycle } from "@revolt/client";
import { State, TransitionType } from "@revolt/client/Controller";
import { IconButton, Ripple, Symbol, typography } from "@revolt/ui";

import { useLingui } from "@lingui/solid/macro";
import { pendingUpdate } from "../../../../src/serviceWorkerInterface";

const isMacOS = navigator.platform.startsWith("Mac");
const isNative = !!window.native;

/**
 * zz: local dev only: draw the desktop title bar in the browser too, to see
 * it on localhost (localStorage zz.fakeFrame = "1")
 */
const fakeFrame =
  import.meta.env.DEV && localStorage.getItem("zz.fakeFrame") === "1";

export function Titlebar() {
  const [isMaximised, setIsMaximised] = createSignal(
    isNative
      ? (window.desktopConfig.get()?.windowState?.isMaximised ?? false)
      : false,
  );
  const { t } = useLingui();
  const { lifecycle } = useClientLifecycle();

  function isDisconnected() {
    return [
      State.Connecting,
      State.Disconnected,
      State.Reconnecting,
      State.Offline,
    ].includes(lifecycle.state());
  }

  function maximise() {
    window.native?.maximise();
    setIsMaximised((t) => !t);
  }

  const frame = () =>
    (isNative && !!window.desktopConfig?.get()?.customFrame) || fakeFrame;

  // zz: with our own window frame the app starts right under it (no 8px
  // backdrop strip above the sidebar and content, see SidebarBase/Content)
  createEffect(() =>
    document.documentElement.toggleAttribute("data-window-frame", frame()),
  );

  return (
    <Presence>
      <Show when={frame() || isDisconnected()}>
        <Motion.div
          initial={{ height: 0 }}
          animate={{ height: "29px" }}
          exit={{ height: 0 }}
        >
          <Base disconnected={isDisconnected()}>
            <Title
              macos={isMacOS}
              style={{
                "-webkit-user-select": "none",
                "-webkit-app-region": "drag",
              }}
            >
              <Show when={import.meta.env.DEV}>
                <Symbol size={16}>build</Symbol>
              </Show>
            </Title>
            <DragHandle
              macos={isMacOS && isNative}
              style={{
                "-webkit-user-select": "none",
                "-webkit-app-region": "drag",
              }}
            >
              <Switch>
                <Match when={lifecycle.state() === State.Connecting}>
                  Connecting
                </Match>
                {/* <Match when={lifecycle.state() === State.Connected}>Connected</Match> */}
                <Match when={lifecycle.state() === State.Disconnected}>
                  Disconnected
                  <a
                    onClick={() =>
                      lifecycle.transition({
                        type: TransitionType.Retry,
                      })
                    }
                  >
                    <strong> (reconnect now)</strong>
                  </a>
                </Match>
                <Match when={lifecycle.state() === State.Reconnecting}>
                  Reconnecting
                </Match>
                <Match when={lifecycle.state() === State.Offline}>
                  Device is offline
                  <a
                    onClick={() =>
                      lifecycle.transition({
                        type: TransitionType.Retry,
                      })
                    }
                    style={{
                      "-webkit-app-region": "no-drag",
                    }}
                  >
                    <strong> (reconnect now)</strong>
                  </a>
                </Match>
              </Switch>
              <Show when={pendingUpdate()}>
                <div
                  style={{
                    "-webkit-app-region": "no-drag",
                  }}
                >
                  <IconButton
                    onPress={pendingUpdate()}
                    aria-label={t`Update available, click to reload`}
                    use:floating={{
                      tooltip: {
                        placement: "bottom",
                        content: t`Update available, click to reload`,
                      },
                    }}
                  >
                    <Symbol
                      size={16}
                      style={{ color: "var(--md-sys-color-tertiary)" }}
                    >
                      update
                    </Symbol>
                  </IconButton>
                </div>
              </Show>
            </DragHandle>
            <Show when={(isNative && !isMacOS) || fakeFrame}>
              <Action onClick={() => window.native?.minimise()}>
                <Ripple />
                <Symbol size={20}>minimize</Symbol>
              </Action>
              <Action onClick={maximise}>
                <Ripple />
                <Show
                  when={isMaximised()}
                  fallback={<Symbol size={20}>expand_content</Symbol>}
                >
                  <Symbol size={20}>collapse_content</Symbol>
                </Show>
              </Action>
              <Action onClick={() => window.native?.close()}>
                <Ripple />
                <Symbol size={20}>close</Symbol>
              </Action>
            </Show>
          </Base>
        </Motion.div>
      </Show>
    </Presence>
  );
}

const Base = styled("div", {
  base: {
    flexShrink: 0,
    height: "29px",
    userSelect: "none",

    display: "flex",
    alignItems: "center",

    fill: "var(--md-sys-color-on-surface)",
  },
  variants: {
    disconnected: {
      true: {
        color: "var(--md-sys-color-on-primary-container)",
        background: "var(--md-sys-color-primary-container)",
      },
      // zz: same colour as the server rail on the left (the app backdrop),
      // so the window frame runs into it
      false: {
        color: "var(--md-sys-color-outline)",
        // the exact expression of the app backdrop in Interface.tsx
        background:
          "color-mix(in srgb, var(--md-sys-color-surface-container-lowest) 78%, black)",
      },
    },
  },
});

const Title = styled("div", {
  base: {
    display: "flex",
    gap: "var(--gap-md)",
    alignItems: "center",
    paddingInlineStart: "var(--gap-md)",

    color: "var(--md-sys-color-on-surface)",
    ...typography.raw({ class: "title", size: "small" }),
  },
  variants: {
    macos: {
      true: {
        order: 1,
        paddingInlineEnd: "var(--gap-md)",
      },
    },
  },
});

const DragHandle = styled("div", {
  base: {
    flexGrow: 1,
    height: "100%",

    display: "flex",
    gap: "var(--gap-md)",
    alignItems: "center",
    paddingInlineStart: "var(--gap-md)",

    ...typography.raw({ class: "label", size: "large" }),
  },
  variants: {
    macos: {
      true: {
        marginInlineStart: "70px",
      },
    },
  },
});

const Action = styled("a", {
  base: {
    cursor: "pointer",
    position: "relative",

    display: "grid",
    placeItems: "center",

    height: "100%",
    aspectRatio: "3/2",
  },
});
