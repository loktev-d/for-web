import { useNavigate } from "@solidjs/router";
import { Show } from "solid-js";

import { useLingui } from "@lingui/solid/macro";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useInstance } from "@revolt/instance";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { Button, IconButton } from "@revolt/ui/components/design";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

export function VoiceCallCardActions(props: { size: "xs" | "sm" }) {
  const voice = useVoice();
  const state = useState();
  const navigate = useNavigate();
  const { t } = useLingui();
  const { limits } = useInstance();

  // zz: the full call view uses the Call mockup toolbar
  return (
    <Show when={props.size === "xs"} fallback={<CallToolbar />}>
      <Actions>
        <Show when={props.size === "xs"}>
          <IconButton
            variant="standard"
            size={props.size}
            onPress={() => {
              navigate(voice.channel()?.path ?? "");
              state.appDrawer()?.setShown(true);
            }}
            use:floating={{
              tooltip: {
                placement: "top",
                content: t`Return to voice channel`,
              },
            }}
          >
            <Symbol>arrow_top_left</Symbol>
          </IconButton>
        </Show>
        <Show when={props.size !== "xs" && voice.layout() === "collapsed"}>
          <IconButton
            variant="standard"
            size={props.size}
            onPress={() => voice.toggleLayout("collapsed")}
            use:floating={{
              tooltip: {
                placement: "top",
                content: t`Restore call window`,
              },
            }}
          >
            <Symbol>unfold_more</Symbol>
          </IconButton>
        </Show>
        <IconButton
          size={props.size}
          variant="filled"
          // zz: neutral while talking, red tint when muted
          selected={false}
          style={voice.microphone() ? undefined : MUTED}
          onPress={() => voice.toggleMute()}
          use:floating={{
            tooltip: {
              placement: "top",
              content: voice.speakingPermission
                ? voice.microphone()
                  ? t`Mute`
                  : t`Unmute`
                : t`Missing permission`,
            },
          }}
          isDisabled={!voice.speakingPermission}
        >
          <Show when={voice.microphone()} fallback={<Symbol>mic_off</Symbol>}>
            <Symbol>mic</Symbol>
          </Show>
        </IconButton>
        <IconButton
          size={props.size}
          variant="filled"
          selected={false}
          style={voice.deafen() || !voice.listenPermission ? MUTED : undefined}
          onPress={() => voice.toggleDeafen()}
          use:floating={{
            tooltip: {
              placement: "top",
              content: voice.listenPermission
                ? voice.deafen()
                  ? t`Undeafen`
                  : t`Deafen`
                : t`Missing permission`,
            },
          }}
          isDisabled={!voice.listenPermission}
        >
          <Show
            when={voice.deafen() || !voice.listenPermission}
            fallback={<Symbol>headset</Symbol>}
          >
            <Symbol>headset_off</Symbol>
          </Show>
        </IconButton>
        <IconButton
          size={props.size}
          selected={limits().video && voice.video()}
          variant="filled"
          onPress={() => {
            if (limits().video) voice.toggleCamera();
          }}
          use:floating={{
            tooltip: {
              placement: "top",
              content: limits().video
                ? voice.video()
                  ? t`Stop camera`
                  : t`Start camera`
                : t`Coming soon! 👀`,
            },
          }}
          isDisabled={!limits().video}
        >
          <Symbol>camera_video</Symbol>
        </IconButton>
        <IconButton
          size={props.size}
          variant="filled"
          selected={limits().video && voice.screenshare()}
          onPress={() => {
            if (limits().video) voice.toggleScreenshare();
          }}
          use:floating={{
            tooltip: {
              placement: "top",
              content: limits().video
                ? voice.screenshare()
                  ? t`Stop sharing`
                  : t`Share screen`
                : t`Coming soon! 👀`,
            },
          }}
          isDisabled={!limits().video}
        >
          <Show
            when={!limits().video || voice.screenshare()}
            fallback={<Symbol>stop_screen_share</Symbol>}
          >
            <Symbol>screen_share</Symbol>
          </Show>
        </IconButton>
        <Button
          size={props.size}
          variant="_error"
          onPress={() => voice.disconnect()}
          use:floating={{
            tooltip: {
              placement: "top",
              content: t`End call`,
            },
          }}
        >
          <Symbol>call_end</Symbol>
        </Button>
      </Actions>
    </Show>
  );
}

const MUTED = {
  background: "var(--md-sys-color-error-container)",
  "--color": "var(--md-sys-color-on-error-container)",
};

const Actions = styled("div", {
  base: {
    flexShrink: 0,
    gap: "var(--gap-md)",
    padding: "var(--gap-md)",
    zIndex: 2,

    display: "flex",
    width: "fit-content",
    justifyContent: "center",
    alignSelf: "center",

    borderRadius: "16px",
    background: "var(--md-sys-color-surface-container-low)",
  },
});

/**
 * zz: call toolbar from the Call mockup: 52×48 buttons on a 10px-padded
 * dark pill, an amber labelled share button, a divider and a red leave
 * button
 */
function CallToolbar() {
  const voice = useVoice();
  const { t } = useLingui();
  const { limits } = useInstance();

  return (
    <div role="toolbar" aria-label={t`Call controls`} class={toolbar}>
      <button
        type="button"
        class={callButton({ muted: !voice.microphone() })}
        aria-label={voice.microphone() ? t`Mute` : t`Unmute`}
        disabled={!voice.speakingPermission}
        onClick={() => voice.toggleMute()}
        use:floating={{
          tooltip: {
            placement: "top",
            content: voice.speakingPermission
              ? voice.microphone()
                ? t`Mute`
                : t`Unmute`
              : t`Missing permission`,
          },
        }}
      >
        <Symbol size={21}>{voice.microphone() ? "mic" : "mic_off"}</Symbol>
      </button>
      <button
        type="button"
        class={callButton({
          muted: voice.deafen() || !voice.listenPermission,
        })}
        aria-label={voice.deafen() ? t`Undeafen` : t`Deafen`}
        disabled={!voice.listenPermission}
        onClick={() => voice.toggleDeafen()}
        use:floating={{
          tooltip: {
            placement: "top",
            content: voice.listenPermission
              ? voice.deafen()
                ? t`Undeafen`
                : t`Deafen`
              : t`Missing permission`,
          },
        }}
      >
        <Symbol size={21}>
          {voice.deafen() || !voice.listenPermission
            ? "headset_off"
            : "headset"}
        </Symbol>
      </button>
      <button
        type="button"
        class={callButton({ active: limits().video && voice.video() })}
        aria-label={voice.video() ? t`Stop camera` : t`Start camera`}
        aria-pressed={voice.video()}
        disabled={!limits().video}
        onClick={() => voice.toggleCamera()}
        use:floating={{
          tooltip: {
            placement: "top",
            content: voice.video() ? t`Stop camera` : t`Start camera`,
          },
        }}
      >
        <Symbol size={21}>{voice.video() ? "videocam" : "videocam_off"}</Symbol>
      </button>
      <button
        type="button"
        class={shareButton}
        aria-pressed={voice.screenshare()}
        disabled={!limits().video}
        onClick={() => voice.toggleScreenshare()}
      >
        <Symbol size={19}>
          {voice.screenshare() ? "stop_screen_share" : "screen_share"}
        </Symbol>
        {voice.screenshare() ? t`Stop sharing` : t`Show your screen`}
      </button>
      <span class={divider} />
      <button
        type="button"
        class={leaveButton}
        aria-label={t`End call`}
        onClick={() => voice.disconnect()}
        use:floating={{
          tooltip: { placement: "top", content: t`End call` },
        }}
      >
        <Symbol size={22}>call_end</Symbol>
      </button>
    </div>
  );
}

const toolbar = css({
  flexShrink: 0,
  alignSelf: "center",
  zIndex: 2,
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "10px",
  borderRadius: "16px",
  background: "var(--md-sys-color-surface-container-high)",
});

const callButton = cva({
  base: {
    width: "52px",
    height: "48px",
    display: "grid",
    placeItems: "center",
    borderRadius: "12px",
    border: 0,
    cursor: "pointer",
    background: "var(--md-sys-color-surface-container-highest)",
    color: "var(--md-sys-color-on-surface)",
    transition: "filter var(--transitions-fast)",
    "&:hover": { filter: "brightness(1.15)" },
    "&:disabled": { opacity: 0.5, cursor: "not-allowed" },
  },
  variants: {
    muted: {
      true: {
        background: "var(--md-sys-color-error-container)",
        color: "var(--md-sys-color-on-error-container)",
      },
    },
    active: {
      true: {
        background: "var(--md-sys-color-on-surface)",
        color: "var(--md-sys-color-surface-container-high)",
      },
    },
  },
});

const shareButton = css({
  height: "48px",
  padding: "0 16px",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  borderRadius: "12px",
  border: 0,
  cursor: "pointer",
  fontSize: "14px",
  fontWeight: 600,
  background: "var(--md-sys-color-primary)",
  color: "var(--md-sys-color-on-primary)",
  "&:hover": { filter: "brightness(1.08)" },
  "&:disabled": { opacity: 0.5, cursor: "not-allowed" },
});

const divider = css({
  width: "1px",
  height: "28px",
  background: "var(--md-sys-color-outline-variant)",
});

const leaveButton = css({
  width: "64px",
  height: "48px",
  display: "grid",
  placeItems: "center",
  borderRadius: "12px",
  border: 0,
  cursor: "pointer",
  background: "#e5484d",
  color: "#fff",
  "&:hover": { filter: "brightness(1.1)" },
});
