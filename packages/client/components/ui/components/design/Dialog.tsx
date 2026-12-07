import type { JSX } from "solid-js";
import { createUniqueId, For, Match, Show, splitProps, Switch } from "solid-js";
import { Portal } from "solid-js/web";
import { Motion, Presence } from "solid-motionone";

import { styled } from "styled-system/jsx";

import { useLingui } from "@lingui/solid/macro";

import { Layout, useDevice } from "@revolt/common";
import { Symbol } from "@revolt/ui";
import { css, cva } from "styled-system/css";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { typography } from "./Text";

export interface DialogProps {
  show: boolean;
  onClose: () => void;
}

export interface DialogAction {
  text: JSX.Element;
  onClick?: () => void | Promise<unknown> | true | false;
  isDisabled?: boolean;
  /** zz: red button for destructive actions (Overlays mockup "Удалить") */
  danger?: boolean;
}

type Props = DialogProps & {
  icon?: JSX.Element;
  title?: JSX.Element;
  children: JSX.Element;
  actions?: DialogAction[];
  isDisabled?: boolean;

  scrimBackground?: string;
  /**
   * Minimum breakpoint used to toggle fullscreen dialog.
   */
  fullscreen?: Layout;

  minWidth?: number;
  padding?: number;
  /**
   * zz: corner radius override (px)
   */
  radius?: number;
  /**
   * zz: close X at the end of the title row
   */
  closeButton?: boolean;
};

/**
 * Dialogs provide important prompts in a user flow
 *
 * @specification https://m3.material.io/components/dialogs
 */
export function Dialog(props: Props) {
  const { t } = useLingui();
  const { layout } = useDevice();
  const fullscreen = () =>
    props.fullscreen === "desktop"
      ? true
      : props.fullscreen === "tablet"
        ? layout() === "tablet" || layout() === "phone"
        : layout() === props.fullscreen;

  // used for labeledby
  const modalTitleId = createUniqueId();

  const hasCancel = () =>
    props.actions && props.actions.find((a) => a.onClick === undefined);

  return (
    <Portal mount={document.getElementById("floating")!}>
      <Dialog.Scrim
        show={props.show}
        onClick={props.onClose}
        padding={!fullscreen()}
        fullscreen={fullscreen()}
        style={{
          "--scrim": "rgba(from var(--md-sys-color-scrim) r g b / 0.32)",
          "--background": props.scrimBackground
            ? `url('${props.scrimBackground}'), var(--scrim)`
            : "var(--scrim)",
        }}
      >
        <Presence>
          <Show when={props.show}>
            <Motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, easing: [0.05, 0.7, 0.1, 1.0] }}
              class="dialog"
            >
              <Container
                style={{
                  "min-width":
                    props.minWidth && !fullscreen()
                      ? `${props.minWidth}px`
                      : undefined,
                  padding:
                    props.padding !== undefined
                      ? `${props.padding}px`
                      : undefined,
                  "border-radius":
                    props.radius !== undefined && !fullscreen()
                      ? `${props.radius}px`
                      : undefined,
                }}
                fullscreen={fullscreen()}
                onClick={(e) => e.stopPropagation()}
              >
                <Show when={props.icon}>
                  <Icon>{props.icon}</Icon>
                </Show>
                <Switch>
                  <Match
                    when={props.title && props.closeButton && !fullscreen()}
                  >
                    <div class={titleRow}>
                      <Title>{props.title}</Title>
                      <button
                        type="button"
                        class={closeButton}
                        aria-label={t`Close`}
                        onClick={() => props.onClose()}
                      >
                        <svg
                          aria-hidden="true"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                        >
                          <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </Match>
                  <Match when={props.title && !fullscreen()}>
                    <Title withIcon={typeof props.icon !== "undefined"}>
                      {props.title}
                    </Title>
                  </Match>
                  <Match when={fullscreen()}>
                    <div
                      role="region"
                      aria-labelledby={modalTitleId}
                      class={fsDialogHeader()}
                    >
                      <Show when={hasCancel()}>
                        <IconButton onPress={props.onClose}>
                          <Symbol>close</Symbol>
                        </IconButton>
                      </Show>
                      <Show when={props.title}>
                        <h2
                          class={typography({
                            class: "headline",
                            size: "small",
                          })}
                          id={modalTitleId}
                        >
                          {props.title}
                        </h2>
                      </Show>{" "}
                      <Show when={props.actions && fullscreen()}>
                        <Actions fullscreen={fullscreen()}>
                          <For each={props.actions}>
                            {(action) => (
                              <Show
                                when={
                                  !fullscreen() ||
                                  (fullscreen() && action.onClick)
                                }
                              >
                                <Button
                                  variant="text"
                                  size="sm"
                                  onPress={() => {
                                    if (action.isDisabled) return;

                                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                    const value = action.onClick?.() as any;
                                    if (value instanceof Promise) {
                                      value.then(props.onClose).catch(() => {});
                                    } else if (value !== false) {
                                      props.onClose();
                                    }
                                  }}
                                  isDisabled={
                                    action.isDisabled || props.isDisabled
                                  }
                                >
                                  {action.text}
                                </Button>
                              </Show>
                            )}
                          </For>
                        </Actions>
                      </Show>
                    </div>
                  </Match>
                </Switch>
                <ScrollContent fullscreen={fullscreen()}>
                  <Content class={typography()} fullscreen={fullscreen()}>
                    {props.children}
                  </Content>
                </ScrollContent>
                <Show when={props.actions && !fullscreen()}>
                  <Actions fullscreen={fullscreen()}>
                    <For each={props.actions}>
                      {(action, index) => (
                        <button
                          type="button"
                          // zz: Overlays mockup buttons: grey, the last
                          // action that does something is primary
                          class={dialogButton}
                          data-primary={
                            !!action.onClick &&
                            index() === props.actions!.length - 1
                          }
                          data-danger={!!action.danger}
                          disabled={action.isDisabled || props.isDisabled}
                          onClick={() => {
                            if (action.isDisabled) return;

                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            const value = action.onClick?.() as any;
                            if (value instanceof Promise) {
                              value.then(props.onClose).catch(() => {});
                            } else if (value !== false) {
                              props.onClose();
                            }
                          }}
                        >
                          {action.text}
                        </button>
                      )}
                    </For>
                  </Actions>
                </Show>
              </Container>
            </Motion.div>
          </Show>
        </Presence>
      </Dialog.Scrim>
    </Portal>
  );
}

/**
 * Full-screen scrim shown below dialogs
 *
 * @specification https://m3.material.io/components/dialogs
 */
Dialog.Scrim = (
  props: Omit<
    Parameters<typeof Scrim>[0] & Parameters<typeof ScrimSurface>[0],
    "class"
  >,
) => {
  const [local, remote] = splitProps(props, [
    "children",
    "padding",
    "overflow",
  ]);

  return (
    <Scrim {...remote} class="dialog_scrim" inert={!props.show}>
      <ScrimSurface fullscreen={remote.fullscreen} {...local} />
    </Scrim>
  );
};

const Scrim = styled("div", {
  base: {
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    position: "fixed",
    zIndex: "998",
    maxHeight: "100%",
    paddingTop: "var(--inset-top)",
    paddingInline: "var(--inset-left) var(--inset-right)",
    paddingBottom: "max(var(--inset-bottom), env(keyboard-inset-height, 0px))",

    animationName: "scrimFadeIn",
    animationDuration: "0.1s",
    animationFillMode: "forwards",
    transition: "var(--transitions-medium) all",
  },
  variants: {
    show: {
      false: {
        animationName: "unset",
        pointerEvents: "none",
        background: "transparent",
      },
    },
    dark: {
      true: {
        "--background": "rgba(from var(--md-sys-color-scrim) r g b / 0.9)",
      },
      false: {
        "--background": "rgba(from var(--md-sys-color-scrim) r g b / 0.32)",
      },
    },
    fullscreen: {
      true: {
        paddingTop: "0",
        paddingInline: "0",
        paddingBottom: "0",
      },
    },
  },
  defaultVariants: {
    show: true,
    dark: false,
    fullscreen: false,
  },
});

const ScrimSurface = styled("div", {
  base: {
    width: "100%",
    height: "100%",
    display: "grid",
    userSelect: "none",
    placeItems: "center",
    pointerEvents: "all",
  },
  variants: {
    padding: {
      true: {
        padding: "80px",
        _phone: { padding: "30px" },
      },
    },
    overflow: {
      true: {
        overflowY: "auto",
      },
    },
    fullscreen: {
      true: {
        display: "block",
      },
    },
  },
  defaultVariants: {
    padding: true,
    overflow: true,
    fullscreen: false,
  },
  compoundVariants: [
    {
      fullscreen: true,
      overflow: true,
      css: {
        overflowX: "clip",
        overflowY: "clip",
      },
    },
  ],
});

const Container = styled("div", {
  base: {
    // zz: Overlays mockup dialog: 20px padding
    padding: "20px",
    minWidth: "280px",
    maxWidth: "560px",
    // zz: Stoyak dialogs: smaller corners, hairline, deep shadow
    borderRadius: "14px",
    border: "1px solid var(--md-sys-color-surface-container-highest)",
    boxShadow: "0 24px 64px rgba(0, 0, 0, 0.5)",

    display: "flex",
    flexDirection: "column",

    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-high)",
  },
  variants: {
    fullscreen: {
      true: {
        width: "100vw",
        height: "100dvh",
        maxWidth: "none",
        borderRadius: 0,
        overflow: "hidden",
        padding: "0px",
      },
      false: {},
    },
  },
  defaultVariants: {
    fullscreen: false,
  },
});

const Icon = styled("div", {
  base: {
    alignSelf: "center",
    marginBottom: "16px",
    fill: "var(--md-sys-color-on-surface)",
  },
});

const fsDialogHeader = cva({
  base: {
    height: "3.5rem",
    marginLeft: "1rem",
    background: "var(--md-sys-color-surface-container-high)",
    color: "var(--md-sys-color-on-surface)",
    display: "flex",
    gap: "1rem",
    alignItems: "center",
    flexShrink: 0,
  },
});

/**
 * zz: title with a close X (SharePicker mockup: 34px, 18px line X,
 * #a9adb6), the X pulled into the padding so the title keeps its place
 */
const titleRow = css({
  display: "flex",
  alignItems: "flex-start",
  gap: "8px",
  marginBlockEnd: "14px",
  "& > span": { flexGrow: 1, marginBlockEnd: 0, paddingTop: "1px" },
});

const closeButton = css({
  flexShrink: 0,
  width: "34px",
  height: "34px",
  margin: "-6px -8px -6px 0",
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
});

const Title = styled("span", {
  base: {
    // zz: Overlays mockup dialog title: 17/600, 14px to the content
    fontSize: "17px",
    fontWeight: 600,
    lineHeight: 1.35,
    color: "var(--md-sys-color-on-surface)",
    marginBlockEnd: "14px",
  },
  variants: {
    withIcon: {
      true: {
        textAlign: "center",
      },
    },
  },
  defaultVariants: {
    withIcon: false,
  },
});

const ScrollContent = styled("div", {
  base: {
    display: "flex",
    minHeight: "0",
  },
  variants: {
    fullscreen: {
      true: {
        overflowY: "auto",
      },
    },
  },
  defaultVariants: {
    fullscreen: false,
  },
});

const Content = styled("div", {
  base: {
    color: "var(--md-sys-color-on-surface-variant)",
    flex: 1,
  },
  variants: {
    fullscreen: {
      true: {
        marginTop: "1.5rem",
        marginInline: "1.5rem",
      },
    },
  },
  defaultVariants: {
    fullscreen: false,
  },
});

const Actions = styled("div", {
  base: {
    gap: "8px",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "end",
    marginBlockStart: "20px",
  },

  variants: {
    fullscreen: {
      true: {
        marginInlineStart: "auto",
        marginBlockStart: "unset",
      },
    },
  },

  defaultVariants: {
    fullscreen: false,
  },
});

/** zz: dialog action button per the Overlays mockup: 38px, radius 8 */
const dialogButton = css({
  height: "38px",
  padding: "0 16px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "14px",
  whiteSpace: "nowrap",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  transition: "filter var(--transitions-fast)",
  "&:hover:not(:disabled)": { filter: "brightness(1.12)" },
  "&:disabled": { opacity: 0.5, cursor: "default" },
  "&[data-primary=true]": {
    fontWeight: 600,
    color: "var(--md-sys-color-on-primary)",
    background: "var(--md-sys-color-primary)",
  },
  "&[data-danger=true]": {
    fontWeight: 600,
    color: "#fff",
    background: "#e5484d",
  },
  _phone: { height: "44px", borderRadius: "10px" },
});
