import { createEffect, createSignal, JSX, on, onMount, Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { Titlebar } from "@revolt/app/interface/desktop/Titlebar";
import { useClientLifecycle } from "@revolt/client";
import { State } from "@revolt/client/Controller";
import { CONFIGURATION } from "@revolt/common";
import { useModals } from "@revolt/modal";
import { A, useLocation } from "@revolt/routing";
import { useState } from "@revolt/state";
import { Symbol } from "@revolt/ui";
import { StoyakMark } from "@revolt/ui/components/design/StoyakMark";

import { BubbleProvider, FlowBase } from "./flows/Flow";

/**
 * zz: Login mockup: dark hero on the left, form centred on the right
 */
const root = css({
  width: "100%",
  height: "100%",
  minHeight: 0,
  color: "var(--md-sys-color-on-surface)",
  background:
    "color-mix(in srgb, var(--md-sys-color-surface-container-lowest) 78%, black)",
});

const Page = styled("main", {
  base: {
    display: "flex",
    flexWrap: "wrap",
    width: "100%",
    minHeight: "100%",
  },
});

const Hero = styled("section", {
  base: {
    flex: "1 1 480px",
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: "40px",
    padding: "56px 64px",
    boxSizing: "border-box",
    background: "var(--md-sys-color-surface-container-low)",

    "@media (max-width: 900px)": {
      display: "none",
    },
  },
});

const Content = styled("section", {
  base: {
    flex: "1 1 480px",
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "24px",
    padding: "40px",
    boxSizing: "border-box",

    "@media (max-width: 460px)": {
      padding: "32px 20px",
    },
  },
});

const flowColumn = css({
  width: "100%",
  maxWidth: "380px",
});

const headline = css({
  display: "flex",
  flexDirection: "column",
  gap: "18px",
  maxWidth: "520px",

  "& h1": {
    margin: 0,
    fontSize: "56px",
    lineHeight: 1.04,
    fontWeight: 800,
    letterSpacing: "-0.03em",
  },
  "& p": {
    margin: 0,
    fontSize: "17px",
    lineHeight: 1.5,
    color: "var(--md-sys-color-on-surface-variant)",
  },
});

const serverStatus = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const statusDot = css({
  width: "8px",
  height: "8px",
  borderRadius: "50%",
  flexShrink: 0,
});

const phoneBrand = css({
  display: "none",
  "@media (max-width: 900px)": {
    display: "flex",
    width: "100%",
    maxWidth: "380px",
  },
});

const backLink = css({
  alignSelf: "center",
  width: "100%",
  maxWidth: "380px",
  display: "flex",
  alignItems: "center",
  gap: "6px",
  padding: 0,
  border: 0,
  background: "transparent",
  color: "var(--md-sys-color-on-surface-variant)",
  fontFamily: "inherit",
  fontSize: "13px",
  cursor: "pointer",
});

const switchLine = css({
  margin: 0,
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
  "& a": { color: "var(--md-sys-color-primary)", textDecoration: "none" },
});

/**
 * Stoyak mark: the joystick logo on an amber square, then the name; hover
 * plays the logo animation once
 */
function Brand() {
  let play: (() => void) | undefined;

  return (
    <div class={brand} onPointerEnter={() => play?.()}>
      <span class={brandMark}>
        <StoyakMark size={40} onReady={(fn) => (play = fn)} />
      </span>
      <span class={brandName}>Stoyak</span>
    </div>
  );
}

const brand = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
});

const brandMark = css({
  width: "40px",
  height: "40px",
  borderRadius: "11px",
  display: "grid",
  placeItems: "center",
  overflow: "hidden",
  background: "var(--md-sys-color-primary)",
  color: "var(--md-sys-color-on-primary)",
});

const brandName = css({
  fontSize: "20px",
  fontWeight: 700,
});

let hasMountedAuthFlow = false;

/**
 * Shared layout for every logged-out account flow.
 */
export function AuthPage(props: { children: JSX.Element }) {
  const state = useState();
  const location = useLocation();
  const { lifecycle } = useClientLifecycle();
  const { openModal } = useModals();

  const isCreate = () => location.pathname.includes("/login/create");

  // zz: the mascot bubble is gone; flows still report submits through
  // this context, which now only has to exist
  const bubbleControls = {
    beginSubmit: () => () => {},
    flashError() {},
    flashSuccess() {},
  };

  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let flowElement: HTMLDivElement | undefined;
  let activeFlowAnimation: Animation | undefined;

  createEffect(
    on(
      () => location.pathname,
      () => {
        const shouldAnimate = hasMountedAuthFlow;
        hasMountedAuthFlow = true;

        if (shouldAnimate && !reduceMotion) {
          requestAnimationFrame(() => {
            activeFlowAnimation?.cancel();
            activeFlowAnimation = flowElement?.animate(
              [
                {
                  opacity: 0,
                  transform: "translate3d(20px, 6px, 0)",
                },
                {
                  opacity: 1,
                  transform: "translate3d(0, 0, 0)",
                },
              ],
              {
                duration: 280,
                easing: "cubic-bezier(0.05, 0.7, 0.1, 1)",
              },
            );
          });
        }
      },
    ),
  );

  // zz: is our server answering? (green dot / red dot in the hero)
  const [serverUp, setServerUp] = createSignal<boolean>();
  onMount(() => {
    fetch(CONFIGURATION.DEFAULT_API_URL, { cache: "no-store" })
      .then((res) => setServerUp(res.ok))
      .catch(() => setServerUp(false));
  });

  return (
    <div use:scrollable={{ class: root }}>
      <Titlebar />
      <Page>
        <Hero>
          <Brand />
          <div class={headline}>
            <h1>
              <Trans>People get fucked here.</Trans>
            </h1>
            <p>
              <Trans>And pretty well, too.</Trans>
            </p>
          </div>
          <div class={serverStatus}>
            <span
              class={statusDot}
              style={{
                background:
                  serverUp() === false
                    ? "var(--md-sys-color-error)"
                    : "var(--brand-presence-online)",
              }}
            />
            <Show
              when={serverUp() === false}
              fallback={<Trans>{CONFIGURATION.DEFAULT_HOST} is up</Trans>}
            >
              <Trans>{CONFIGURATION.DEFAULT_HOST} is not answering</Trans>
            </Show>
          </div>
        </Hero>

        <Content>
          <div class={phoneBrand}>
            <Brand />
          </div>
          <Show
            when={
              (lifecycle.state() === State.Error ||
                lifecycle.state() === State.Ready) &&
              state.auth.hasMultiSession()
            }
          >
            <button
              type="button"
              class={backLink}
              onClick={() => {
                state.auth.popNextPath();
                openModal({ type: "swap_user" });
              }}
            >
              <Symbol size={18}>arrow_back</Symbol>
              <Trans>Back</Trans>
            </button>
          </Show>
          <div ref={flowElement} class={flowColumn}>
            <BubbleProvider value={bubbleControls}>
              <FlowBase>{props.children}</FlowBase>
            </BubbleProvider>
          </div>
          <Show when={isCreate()}>
            <p class={switchLine}>
              <Trans>Already have an account?</Trans>{" "}
              <A href="/login/auth">
                <Trans>Log in</Trans>
              </A>
            </p>
          </Show>
        </Content>
      </Page>
    </div>
  );
}
