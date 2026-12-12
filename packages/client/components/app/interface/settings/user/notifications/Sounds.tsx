import { Trans, useLingui } from "@lingui/solid/macro";
import { For, JSX } from "solid-js";

import { useSound } from "@revolt/client";
import type { SoundKey } from "@revolt/client/Sounds";
import { useState } from "@revolt/state";
import { Symbol } from "@revolt/ui";

import {
  IconAction,
  ListRow,
  SettingsSection,
  Toggle,
} from "../voice/controls";

/**
 * zz: sound toggles as switch rows with a "play" button
 */
export default function Sounds() {
  const { sounds } = useState();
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
  ];

  return (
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
  );
}
