import { Accessor, JSX, Setter, Show } from "solid-js";
import { Motion, Presence } from "solid-motionone";

import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useLingui } from "@lingui/solid/macro";

import { useDevice } from "@revolt/common";
import { Breadcrumbs, Symbol, Text } from "@revolt/ui";

import { SettingsList } from "..";
import { useSettingsNavigation } from "../Settings";

/**
 * Content portion of the settings menu
 */
export function SettingsContent(props: {
  onClose?: () => void;
  children: JSX.Element;
  list: Accessor<SettingsList<unknown>>;
  title: (ctx: SettingsList<never>, key: string) => string;
  page: Accessor<string | undefined>;
  ref: Setter<HTMLDivElement | undefined>;
  action: Accessor<(() => JSX.Element) | undefined>;
}) {
  const { navigate } = useSettingsNavigation();
  const { t } = useLingui();
  const device = useDevice();
  const phone = () => device.layout() === "phone";

  /**
   * zz: phone back: up one level, or close settings from a top-level page
   */
  function back() {
    const parts = props.page()!.split("/");
    if (parts.length > 1) navigate(parts.slice(0, -1).join("/"));
    else props.onClose?.();
  }
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div ref={props.ref} use:scrollable={{ class: base }}>
      <Show when={props.page() && phone()}>
        <header class={phoneHeader}>
          <button
            type="button"
            class={phoneBack}
            aria-label={t`Back`}
            onClick={back}
          >
            <Symbol size={22}>arrow_back_ios_new</Symbol>
          </button>
          <h1>
            {props.title(
              props.list() as SettingsList<never>,
              props.page()!.split("/").pop()!,
            )}
          </h1>
        </header>
      </Show>
      <Show when={props.page()}>
        <InnerContent class="settings_cont">
          <InnerColumn>
            {/* zz: every page has its title, "account" included */}
            <Show when={!phone()}>
              <div class={pageTitle}>
                <Text class="title" size="large">
                  <Breadcrumbs
                    elements={props.page()!.split("/")}
                    renderElement={(key) =>
                      props.title(props.list() as SettingsList<never>, key)
                    }
                    navigate={(keys) => navigate(keys.join("/"))}
                  />
                </Text>
              </div>
            </Show>
            {props.children}
            <div class={css({ minHeight: "80px" })} />
          </InnerColumn>
        </InnerContent>
      </Show>
      <ActionRail>
        <Show when={props.onClose}>
          <CloseAction class="close">
            <button
              type="button"
              class={closeButton}
              aria-label={t`Close`}
              onClick={() => props.onClose?.()}
            >
              <Symbol size={20}>close</Symbol>
            </button>
          </CloseAction>
        </Show>
        <FloatingActions>
          <Presence>
            <Show when={props.action()} keyed>
              {(renderAction) => (
                <Motion.div
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{
                    opacity: 0,
                    scale: 0.8,
                    transition: {
                      duration: reduceMotion ? 0 : 0.2,
                      easing: [0.3, 0, 0.8, 0.15],
                    },
                  }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.3,
                    easing: [0.05, 0.7, 0.1, 1],
                  }}
                  style={{ "transform-origin": "center" }}
                >
                  {renderAction()}
                </Motion.div>
              )}
            </Show>
          </Presence>
        </FloatingActions>
      </ActionRail>
    </div>
  );
}

/**
 * Base styles
 */
const base = css({
  minWidth: 0,
  flex: "1 1 800px",
  flexDirection: "row",
  display: "flex",
  // zz: Settings mockups: flat content surface next to the sidebar
  background: "var(--md-sys-color-surface-container-high)",

  // Keep unpromoted: avoids stale-layer text blur and prevent the fixed action
  // rail from scrolling with this element instead of the viewport on tablet
  willChange: "auto !important",

  "& > a": {
    textDecoration: "none",
  },

  _phone: {
    borderRadius: 0,
    flexDirection: "column",
    background: "var(--md-sys-color-surface-container-low)",
  },
});

/**
 * zz: MobileSettings mockup header: 56px, 44px back button, 18/600 title
 */
const phoneHeader = css({
  position: "sticky",
  top: 0,
  zIndex: 3,
  flexShrink: 0,
  height: "56px",
  display: "flex",
  alignItems: "center",
  gap: "4px",
  padding: "0 6px",
  background: "var(--md-sys-color-surface-container-low)",
  "& h1": {
    margin: 0,
    fontSize: "18px",
    fontWeight: 600,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

const phoneBack = css({
  width: "44px",
  height: "44px",
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  borderRadius: "10px",
  border: 0,
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  cursor: "pointer",
});

/**
 * Settings pane
 */
const InnerContent = styled("div", {
  base: {
    gap: "13px",
    minWidth: 0,
    width: "100%",
    display: "flex",
    // zz: mockup: 48px from the sidebar, 680px column, 32px on top
    maxWidth: "728px",
    padding: "32px 0 32px 48px",
    justifyContent: "stretch",
    zIndex: 1,

    _tablet: { padding: "12px" },
    // zz: MobileSettings mockup: 8px 16px 24px
    _phone: { padding: "8px 16px 24px" },
  },
});

/**
 * Pane content column
 */
const InnerColumn = styled("div", {
  base: {
    width: "100%",
    gap: "var(--gap-md)",
    display: "flex",
    flexDirection: "column",
    marginBlockEnd: "32px",
  },
});

/**
 * Viewport-height rail for settings controls
 */
const ActionRail = styled("div", {
  base: {
    height: "100%",
    minWidth: "56px",
    // zz: close button 24px right of the content column, level with the title
    padding: "32px 24px var(--gap-xl)",

    zIndex: 2,
    flexGrow: 1,
    flexShrink: 0,
    alignSelf: "flex-start",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    justifyContent: "space-between",
    position: "sticky",
    top: 0,

    _tablet: {
      position: "fixed",
      insetInlineEnd: 0,
      height: "100dvh",
      padding: "12px",
      paddingBlockStart: "calc(12px + var(--inset-top))",
      paddingInlineEnd: "calc(12px + var(--inset-right))",
      paddingBlockEnd: "calc(12px + var(--inset-bottom))",
      alignItems: "flex-end",
      justifyContent: "flex-end",
      pointerEvents: "none",

      "& > *": {
        pointerEvents: "auto",
      },
    },
  },
});

/**
 * Bottom-end anchor for actions belonging to the current settings page
 */
const FloatingActions = styled("div", {
  base: {
    height: "fit-content",
  },
});

/**
 * Positioning for close button
 */
const CloseAction = styled("div", {
  base: {
    visibility: "visible",

    _tablet: {
      display: "none",
    },
  },
});

/**
 * zz: page title, 22/600 as in the mockups
 */
const pageTitle = css({
  // with the column gap: 26px to the first section, as in the mockup
  marginBottom: "18px",
  "& > *, & > * *": {
    fontSize: "22px !important",
    fontWeight: "600 !important",
    lineHeight: "1.3 !important",
  },
});

/**
 * zz: round outlined close button from the mockups
 */
const closeButton = css({
  width: "40px",
  height: "40px",
  display: "grid",
  placeItems: "center",
  borderRadius: "50%",
  border: "1px solid #3a3d44",
  background: "transparent",
  color: "var(--md-sys-color-on-surface-variant)",
  cursor: "pointer",
  "&:hover": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
});
