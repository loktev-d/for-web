import { Trans, useLingui } from "@lingui/solid/macro";
import { createResizeObserver } from "@solid-primitives/resize-observer";
import { createEffect, createMemo, For, onMount, Show } from "solid-js";
import { TrackLoop } from "solid-livekit-components";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useDevice } from "@revolt/common";
import { InRoom, useVoice } from "@revolt/rtc";
import { IconButton } from "@revolt/ui/components/design";
import { Symbol } from "@revolt/ui/components/utils/Symbol";
import { scrollableStyles } from "@revolt/ui/directives";

import { CallSpinner } from "./CallSpinner";
import { ParticipantTile, tile } from "./ParticipantTile";
import { VoiceCallCardActions } from "./VoiceCallCardActions";
import { VoiceCallCardPhone } from "./VoiceCallCardPhone";
import { VoiceCallCardStatus } from "./VoiceCallCardStatus";
import { VoiceCallCollapsedBar } from "./VoiceCallCollapsedBar";

/**
 * Call card (active)
 */
export function VoiceCallCardActiveRoom() {
  const voice = useVoice();
  const device = useDevice();
  const collapsed = createMemo(() => voice.layout() === "collapsed");
  // zz: a spinner over the stage until the call is up
  const connecting = () =>
    voice.state() === "CONNECTING" || voice.state() === "RECONNECTING";

  // zz: phones get their own call screen (MobileCall mockup)
  return (
    <Show
      when={device.layout() === "phone"}
      fallback={
        <Show when={!collapsed()} fallback={<VoiceCallCollapsedBar />}>
          <View collapsed={collapsed()}>
            <Show when={connecting()}>
              <div class={connectingOverlay}>
                <CallSpinner size={28} />
                <span>
                  <Show
                    when={voice.state() === "RECONNECTING"}
                    fallback={<Trans>Connecting…</Trans>}
                  >
                    <Trans>Reconnecting…</Trans>
                  </Show>
                </span>
              </div>
            </Show>
            <Participants />
            <VoiceCallControls>
              <VoiceCallControlHolder left collapsed={collapsed()}>
                <VoiceCallCardStatus />
              </VoiceCallControlHolder>
              <VoiceCallCardActions size="sm" />
              <VoiceCallControlHolder right collapsed={collapsed()}>
                <LayoutButtons />
              </VoiceCallControlHolder>
            </VoiceCallControls>
          </View>
        </Show>
      }
    >
      <VoiceCallCardPhone />
    </Show>
  );
}

function LayoutButtons() {
  const voice = useVoice();
  const { t } = useLingui();

  // zz: CallDocked mockup: collapse and full screen, 36px, grey
  return (
    <>
      <IconButton
        size="sm"
        variant="standard"
        onPress={() => voice.toggleLayout("collapsed")}
        use:floating={{
          tooltip: { placement: "top", content: t`Collapse call` },
        }}
      >
        <Symbol>keyboard_arrow_up</Symbol>
      </IconButton>
      <IconButton
        size="sm"
        variant="standard"
        onPress={() => voice.toggleLayout("fullscreen")}
        use:floating={{
          tooltip: {
            placement: "top",
            content:
              voice.layout() === "fullscreen"
                ? t`Exit full screen`
                : t`Full screen`,
          },
        }}
      >
        <Show
          when={voice.layout() === "fullscreen"}
          fallback={<Symbol>fullscreen</Symbol>}
        >
          <Symbol>fullscreen_exit</Symbol>
        </Show>
      </IconButton>
    </>
  );
}

const TILE_MIN_WIDTH = "250px",
  TILE_MIN_FOCUS_HEIGHT = "128px";

/**
 * Show a grid of participants
 */
function Participants() {
  const voice = useVoice();
  const { t } = useLingui();

  // Modify this value to get test tracks
  const testTrackCount = 0;

  let callRef: HTMLDivElement | undefined;

  const tileWidth = () => {
    const vidWidth = Math.round(
      100 / (voice.vidTracks().length + testTrackCount),
    );
    return `max(${TILE_MIN_WIDTH}, ${vidWidth}% - var(--gap-md))`;
  };

  // Clear out any focus when the track that was focused is no longer available.
  createEffect(() => {
    if (!voice.focusTrack()) voice.toggleFocus();
  });

  onMount(() => {
    createResizeObserver(callRef, ({ width, height }, el) => {
      if (el === callRef) {
        el.style.setProperty("--vc-w", `${width}px`);
        el.style.setProperty("--vc-h", `${height}px`);
      }
    });
  });

  return (
    <Call ref={callRef} class={voice.focusId() ? "" : scrollableStyles()}>
      <InRoom>
        <FocusedParticipant />
        <Show when={voice.focusId()}>
          <ShowBarButtonHolder>
            <div style={{ "margin-bottom": "10px" }}>
              <IconButton
                size="xs"
                variant={"tonal"}
                onPress={() => voice.toggleShowBar()}
                use:floating={{
                  tooltip: {
                    placement: "top",
                    content: voice.showBar() ? t`Hide Others` : t`Show Others`,
                  },
                }}
              >
                <Show
                  when={voice.showBar()}
                  fallback={<Symbol>keyboard_arrow_up</Symbol>}
                >
                  <Symbol>keyboard_arrow_down</Symbol>
                </Show>
              </IconButton>
            </div>
          </ShowBarButtonHolder>
        </Show>
        <Grid
          focus={!!voice.focusId()}
          show={voice.showBar()}
          class={voice.focusId() ? scrollableStyles({ direction: "x" }) : ""}
          style={{ "--vc-tile-width": tileWidth() }}
        >
          <TrackLoop
            tracks={() => voice.vidTracks().filter((t) => !voice.isFocus(t))}
          >
            {() => <ParticipantTile />}
          </TrackLoop>
          <For each={Array(testTrackCount)}>
            {() => (
              <div
                class={
                  tile({ fullscreen: voice.layout() === "fullscreen" }) +
                  " vc_tile"
                }
              />
            )}
          </For>
        </Grid>
      </InRoom>
    </Call>
  );
}

function FocusedParticipant() {
  const voice = useVoice();

  return (
    <Show when={voice.focusTrack()}>
      <TrackLoop tracks={() => [voice.focusTrack()!]}>
        {() => (
          <FocusBox>
            <ParticipantTile focus />
          </FocusBox>
        )}
      </TrackLoop>
    </Show>
  );
}

const connectingOverlay = css({
  position: "absolute",
  inset: 0,
  zIndex: 2,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "12px",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "#0e0f12",
  borderRadius: "inherit",
});

const View = styled("div", {
  base: {
    position: "relative",
    minHeight: 0,
    height: "100%",
    width: "100%",

    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    // zz: Call mockup: 14px between stage, tiles and toolbar, 20px edges
    gap: "14px",
    padding: "18px",
    transition: "padding var(--transitions-medium)",
  },
  variants: {
    collapsed: {
      true: { padding: 0 },
    },
  },
});

const VoiceCallControls = styled("div", {
  base: {
    display: "flex",
    flexShrink: 0,
    overflow: "hidden",
  },
});

const VoiceCallControlHolder = styled("div", {
  base: {
    display: "flex",
    flex: 1,
    alignSelf: "center",
    gap: "var(--gap-md)",
    padding: "var(--gap-md)",
    opacity: 1,
    transition: "opacity var(--transitions-medium)",
  },
  variants: {
    left: {
      true: {
        justifyContent: "flex-start",
        overflow: "hidden",
      },
    },
    right: {
      true: {
        justifyContent: "flex-end",
      },
    },
    collapsed: {
      true: {
        opacity: 0,
        pointerEvents: "none",
      },
    },
  },
});

const ShowBarButtonHolder = styled("div", {
  base: {
    height: 0,
    alignSelf: "center",
    overflow: "visible",
    display: "flex",
    flexDirection: "column-reverse",
  },
});

const Call = styled("div", {
  base: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    gap: "var(--gap-sm)",
    flexGrow: 1,
    minHeight: 0,
  },
});

const Grid = styled("div", {
  base: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "safe center",
    alignContent: "safe center",
    minHeight: "100%",
    gap: "12px",
  },

  variants: {
    focus: {
      true: {
        flexDirection: "column",
        // Call mockup: a 128px strip under the stream
        height: TILE_MIN_FOCUS_HEIGHT,
        minHeight: 0,
        transition: "height .3s ease",

        "& .vc_tile": {
          width: "auto",
          height: "100%",
        },
      },
    },
    show: {
      false: {
        height: 0,
      },
    },
  },
});

const FocusBox = styled("div", {
  base: {
    height: 0,
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    margin: "0 auto",
  },
});
