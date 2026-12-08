import { Show } from "solid-js";

import { useLingui } from "@lingui/solid/macro";

import { useState } from "@revolt/state";

import { Symbol } from "../../utils/Symbol";

/**
 * Component that shows user voice status icons populated with client state
 */
export function VoiceStatefulUserIcons(props: {
  userId: string;
  muted?: boolean;
  deafened?: boolean;
  camera?: boolean;
  screenshare?: boolean;
}) {
  const { t } = useLingui();
  const state = useState();

  const isMuted = () =>
    state.voice.getUserMuted(props.userId) ? "by-user" : props.muted || false;

  return (
    <>
      {/* zz: with call audio off the headphones say it all */}
      <Show when={isMuted() && !props.deafened}>
        <Symbol
          size={16}
          color="var(--md-sys-color-error)"
          use:floating={{
            tooltip:
              isMuted() === "by-user"
                ? {
                    placement: "top",
                    content: t`You muted this user.`,
                  }
                : undefined,
          }}
        >
          mic_off
        </Symbol>
      </Show>
      <Show when={props.deafened}>
        <Symbol size={16} color="var(--md-sys-color-error)">
          headset_off
        </Symbol>
      </Show>
      <Show when={props.camera}>
        <Symbol size={16}>camera_video</Symbol>
      </Show>
      {/* zz: streaming is a red LIVE badge, easy to spot in the list */}
      <Show when={props.screenshare}>
        <span
          style={{
            "font-size": "10px",
            "font-weight": 700,
            "letter-spacing": "0.04em",
            color: "#fff",
            background: "#e5484d",
            padding: "2px 6px",
            "border-radius": "4px",
            "line-height": "1.2",
          }}
        >
          LIVE
        </span>
      </Show>
    </>
  );
}
