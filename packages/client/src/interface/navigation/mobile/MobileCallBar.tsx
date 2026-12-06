import { Show } from "solid-js";

import { useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useNavigate } from "@revolt/routing";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";

import { ICON, LineIcon } from "./icons";

/**
 * zz: "in voice" strip above the tab bar (MobileChannels mockup);
 * tapping it opens the call, the button mutes the microphone
 */
export function MobileCallBar() {
  const { t } = useLingui();
  const voice = useVoice();
  const state = useState();
  const navigate = useNavigate();

  const connected = () => voice.state() === "CONNECTED";
  const colour = () =>
    connected() ? "var(--brand-presence-online)" : "var(--brand-presence-idle)";

  return (
    <Show when={voice.channel()}>
      {(channel) => (
        <div class={strip}>
          <div
            class={card}
            role="button"
            tabindex="0"
            onClick={() => {
              navigate(channel().path);
              state.appDrawer()?.setShown(true);
            }}
          >
            <LineIcon size={18} stroke={colour()} strokeWidth={2.4}>
              <path d={ICON.signal} />
            </LineIcon>
            <span class={text}>
              <span class={title} style={{ color: colour() }}>
                {connected()
                  ? t`In voice · ${channel().displayName ?? ""}`
                  : t`Connecting…`}
              </span>
              <span class={sub}>{t`tap to open the call`}</span>
            </span>
            <button
              type="button"
              class={micButton}
              aria-pressed={!voice.microphone()}
              aria-label={voice.microphone() ? t`Mute` : t`Unmute`}
              onClick={(e) => {
                e.stopPropagation();
                voice.toggleMute();
              }}
            >
              <Show
                when={voice.microphone()}
                fallback={
                  <LineIcon size={18}>
                    <path d={ICON.micOff} />
                  </LineIcon>
                }
              >
                <LineIcon size={18}>
                  <rect x="9" y="2" width="6" height="12" rx="3" />
                  <path d={ICON.micArc} />
                </LineIcon>
              </Show>
            </button>
          </div>
        </div>
      )}
    </Show>
  );
}

const strip = css({
  flexShrink: 0,
  padding: "8px 10px",
  background: "var(--md-sys-color-surface-container-lowest)",
  borderTop: "1px solid var(--md-sys-color-surface-container)",
});

const card = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  height: "52px",
  padding: "0 8px 0 12px",
  borderRadius: "12px",
  cursor: "pointer",
  textDecoration: "none",
  background: "#17201a",
});

const text = css({
  display: "flex",
  flexDirection: "column",
  flexGrow: 1,
  minWidth: 0,
});

const title = css({
  fontSize: "14px",
  fontWeight: 600,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

const sub = css({
  fontSize: "12px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const micButton = css({
  flexShrink: 0,
  width: "40px",
  height: "40px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
  border: 0,
  borderRadius: "10px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-highest)",
  "&[aria-pressed=true]": { color: "var(--md-sys-color-error)" },
});
