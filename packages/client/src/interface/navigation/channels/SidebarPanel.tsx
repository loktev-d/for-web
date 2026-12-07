import { Show, createSignal, onCleanup } from "solid-js";

import { useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useUser } from "@revolt/client";
import { useDevice } from "@revolt/common";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { useNavigate } from "@revolt/routing";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { Symbol } from "@revolt/ui";
import { PresenceAvatar } from "@revolt/ui/components/design/PresenceAvatar";
import { CallSpinner } from "@revolt/ui/components/features/voice/callCard/CallSpinner";

import { UserMenu } from "../servers/UserMenu";

/**
 * zz: bottom of the channel sidebar — voice connection card (while in a call)
 * and the own user row with mic / deafen / settings, like the Stoyak mockup
 */
export function SidebarPanel() {
  const { t } = useLingui();
  const user = useUser();
  const voice = useVoice();
  const state = useState();
  const navigate = useNavigate();
  const { openModal } = useModals();
  const { limits } = useInstance();
  const { layout } = useDevice();

  const [anchor, setAnchor] = createSignal<HTMLDivElement>();

  // round trip to the LiveKit server, refreshed every couple of seconds
  const [ping, setPing] = createSignal<number>();
  const timer = setInterval(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rtt = (voice.room() as any)?.engine?.client?.rtt;
    setPing(typeof rtt === "number" && rtt > 0 ? Math.round(rtt) : undefined);
  }, 2000);
  onCleanup(() => clearInterval(timer));

  const inCall = () => !!voice.channel();
  const connected = () => voice.state() === "CONNECTED";

  const micOn = () =>
    inCall() ? voice.microphone() : state.voice.micOn && !state.voice.deafen;
  const deafened = () => (inCall() ? voice.deafen() : state.voice.deafen);

  function toggleMic() {
    if (inCall()) return voice.toggleMute();
    if (state.voice.deafen) {
      state.voice.deafen = false;
      state.voice.micOn = true;
    } else state.voice.micOn = !state.voice.micOn;
  }

  function toggleDeafen() {
    if (inCall()) return voice.toggleDeafen();
    state.voice.deafen = !state.voice.deafen;
  }

  const presenceLabel = () => {
    switch (user()?.presence) {
      case "Online":
        return t`Online`;
      case "Idle":
        return t`Idle`;
      case "Focus":
        return t`Focus`;
      case "Busy":
        return t`Do Not Disturb`;
      default:
        return t`Invisible`;
    }
  };

  const statusLine = () =>
    user()?.status?.text || (inCall() ? t`In a call` : presenceLabel());

  // zz: phones show the call strip above the tab bar and "You" holds
  // the own profile, so the panel is desktop-only
  return (
    <Show when={layout() !== "phone"}>
      <Panel>
        <Show when={voice.channel()}>
          {(channel) => (
            <Call>
              <div class={callRow}>
                {/* zz: a spinner until the call is up */}
                <Show when={connected()} fallback={<CallSpinner size={18} />}>
                  <Symbol size={18} color="var(--brand-presence-online)">
                    signal_cellular_alt
                  </Symbol>
                </Show>
                <a
                  class={callText}
                  onClick={() => {
                    navigate(channel().path);
                    state.appDrawer()?.setShown(true);
                  }}
                >
                  <span
                    class={callTitle}
                    style={{
                      color: connected()
                        ? "var(--brand-presence-online)"
                        : "var(--brand-presence-idle)",
                    }}
                  >
                    {connected() ? t`Voice connected` : t`Connecting…`}
                  </span>
                  <span class={sub}>
                    {/* zz: the other person's name in a private call */}
                    {channel().displayName}
                    <Show when={ping()}>
                      {channel().displayName ? " · " : ""}
                      {ping()} ms
                    </Show>
                  </span>
                </a>
                <button
                  class={hangup}
                  aria-label={t`Disconnect`}
                  use:floating={{
                    tooltip: { placement: "top", content: t`Disconnect` },
                  }}
                  onClick={() => voice.disconnect()}
                >
                  <Symbol size={20}>call_end</Symbol>
                </button>
              </div>
              <Show when={limits().video}>
                <div class={callButtons}>
                  <button
                    class={pill}
                    aria-pressed={voice.screenshare()}
                    onClick={() => voice.toggleScreenshare()}
                  >
                    <Symbol size={16}>
                      {voice.screenshare()
                        ? "stop_screen_share"
                        : "screen_share"}
                    </Symbol>
                    {voice.screenshare() ? t`Stop` : t`Screen`}
                  </button>
                  <button
                    class={pill}
                    aria-pressed={voice.video()}
                    onClick={() => voice.toggleCamera()}
                  >
                    <Symbol size={16}>
                      {voice.video() ? "videocam_off" : "videocam"}
                    </Symbol>
                    {t`Camera`}
                  </button>
                </div>
              </Show>
            </Call>
          )}
        </Show>

        <Show when={user()}>
          {(me) => (
            <div class={userRow}>
              <div
                ref={setAnchor}
                class={userButton}
                role="button"
                tabindex="0"
                aria-haspopup="menu"
                // zz: Enter / Space open the menu like a click does
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.currentTarget.click();
                  }
                }}
              >
                {/* Main mockup: 34px, dot 10 + 3 at -2 */}
                <PresenceAvatar
                  size={34}
                  src={me().avatarURL}
                  fallback={me().username}
                  presence={me().presence}
                  dot={10}
                  dotBorder={3}
                  dotOffset={-2}
                  interactive
                />
                <span class={userText}>
                  <span class={userName}>{me().displayName}</span>
                  <span class={sub}>{statusLine()}</span>
                </span>
              </div>
              <UserMenu anchor={anchor} placement="top-start" />
              <button
                class={iconButton}
                aria-pressed={!micOn()}
                aria-label={micOn() ? t`Mute` : t`Unmute`}
                use:floating={{
                  tooltip: {
                    placement: "top",
                    content: micOn() ? t`Mute` : t`Unmute`,
                  },
                }}
                onClick={toggleMic}
              >
                <Symbol size={20}>{micOn() ? "mic" : "mic_off"}</Symbol>
              </button>
              <button
                class={iconButton}
                aria-pressed={deafened()}
                aria-label={deafened() ? t`Undeafen` : t`Deafen`}
                use:floating={{
                  tooltip: {
                    placement: "top",
                    content: deafened() ? t`Undeafen` : t`Deafen`,
                  },
                }}
                onClick={toggleDeafen}
              >
                <Symbol size={20}>
                  {deafened() ? "headset_off" : "headphones"}
                </Symbol>
              </button>
              <button
                class={iconButton}
                aria-label={t`Settings`}
                use:floating={{
                  tooltip: { placement: "top", content: t`Settings` },
                }}
                onClick={() => openModal({ type: "settings", config: "user" })}
              >
                <Symbol size={20}>settings</Symbol>
              </button>
            </div>
          )}
        </Show>
      </Panel>
    </Show>
  );
}

const Panel = styled("div", {
  base: {
    flexShrink: 0,
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    padding: "8px",
    background: "var(--md-sys-color-surface-container-lowest)",
    paddingBottom: "max(8px, var(--inset-bottom))",
  },
});

const Call = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    padding: "10px",
    borderRadius: "10px",
    background: "var(--md-sys-color-surface-container-high)",
  },
});

const callRow = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
});

const callText = css({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  flexGrow: 1,
  cursor: "pointer",
  textDecoration: "none",
});

const callTitle = css({
  fontSize: "13px",
  fontWeight: 600,
});

const sub = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const hangup = css({
  flexShrink: 0,
  width: "32px",
  height: "32px",
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  color: "var(--md-sys-color-error)",
  background:
    "color-mix(in srgb, var(--md-sys-color-error) 14%, var(--md-sys-color-surface-container-high))",
  "&:hover": {
    color: "var(--md-sys-color-on-error)",
    background: "var(--md-sys-color-error)",
  },
});

const callButtons = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "6px",
});

const pill = css({
  height: "32px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "6px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  "&:hover": {
    background: "var(--md-sys-color-surface-bright)",
  },
  "&[aria-pressed=true]": {
    color: "var(--md-sys-color-on-primary)",
    background: "var(--md-sys-color-primary)",
  },
});

const userRow = css({
  display: "flex",
  alignItems: "center",
  // Main mockup: 8px between the parts, 4px on the right
  gap: "8px",
  paddingRight: "4px",
  "--avatar-ring": "var(--md-sys-color-surface-container-lowest)",
  color: "var(--md-sys-color-on-surface)",
});

const userButton = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  minWidth: 0,
  flexGrow: 1,
  padding: "4px 6px",
  borderRadius: "8px",
  cursor: "pointer",
  "&:hover": {
    background: "var(--md-sys-color-surface-container)",
    "--avatar-ring": "var(--md-sys-color-surface-container)",
  },
});

const userText = css({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
});

const userName = css({
  fontSize: "13px",
  fontWeight: 600,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const iconButton = css({
  flexShrink: 0,
  width: "32px",
  height: "32px",
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  background: "transparent",
  color: "var(--md-sys-color-on-surface-variant)",
  "&:hover": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container)",
  },
  "&[aria-pressed=true]": {
    color: "var(--md-sys-color-error)",
  },
});
