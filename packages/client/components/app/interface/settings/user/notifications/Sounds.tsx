import { Trans, useLingui } from "@lingui/solid/macro";
import { For, JSX, Show } from "solid-js";

import { useSound } from "@revolt/client";
import { useState } from "@revolt/state";
import type { TypeSounds } from "@revolt/state/stores/Sounds";
import { Symbol } from "@revolt/ui";

import {
  IconAction,
  ListRow,
  SettingsSection,
  Toggle,
} from "../voice/controls";

type SoundKey = keyof TypeSounds;

/**
 * zz: sound toggles as switch rows with a "play" button
 */
export default function Sounds() {
  const { settings, sounds } = useState();
  const soundController = useSound();
  const { t } = useLingui();

  const entries: { key: SoundKey; title: JSX.Element }[] = [
    { key: "message", title: <Trans>Message Received</Trans> },
    { key: "mute", title: <Trans>Mute</Trans> },
    { key: "unmute", title: <Trans>Unmute</Trans> },
    { key: "deafen", title: <Trans>Deafen</Trans> },
    { key: "undeafen", title: <Trans>Undeafen</Trans> },
    { key: "userJoinVoice", title: <Trans>User Joined Call</Trans> },
    { key: "userLeaveVoice", title: <Trans>User Left Call</Trans> },
    { key: "streamStart", title: <Trans>Stream Start</Trans> },
    { key: "streamEnd", title: <Trans>Stream End</Trans> },
  ];

  return (
    <Show when={settings.desktopNotificationsState !== "unsupported"}>
      <SettingsSection list title={<Trans>Sounds</Trans>}>
        <For each={entries}>
          {(entry) => (
            <ListRow
              title={entry.title}
              trailing={
                <>
                  <IconAction
                    label={t`Play sound`}
                    onClick={() => soundController.playSound(entry.key, true)}
                  >
                    <Symbol size={18}>volume_up</Symbol>
                  </IconAction>
                  <Toggle
                    checked={sounds.enabled(entry.key)}
                    onChange={() => sounds.toggle(entry.key)}
                  />
                </>
              }
            />
          )}
        </For>
      </SettingsSection>
    </Show>
  );
}
