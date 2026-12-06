import { For, Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import { useState } from "@revolt/state";
import {
  AVAILABLE_EXPERIMENTS,
  EXPERIMENTS,
} from "@revolt/state/stores/Experiments";

import { SettingsPage, SettingsSection, SwitchRow } from "./voice/controls";

/**
 * zz: "Advanced", laid out like the VoiceSettings mockup
 */
export default function AdvancedSettings() {
  const state = useState();

  return (
    <SettingsPage>
      <SettingsSection list title={<Trans>Interface</Trans>}>
        <SwitchRow
          title={<Trans>Compact mode</Trans>}
          checked={!!state.settings.getValue("appearance:compact_mode")}
          onChange={(on) =>
            state.settings.setValue("appearance:compact_mode", on)
          }
        />
        <SwitchRow
          title={<Trans>Show 'copy ID' in context menus</Trans>}
          checked={!!state.settings.getValue("advanced:copy_id")}
          onChange={(on) => state.settings.setValue("advanced:copy_id", on)}
        />
        <SwitchRow
          title={<Trans>Show admin panel shortcuts in context menus</Trans>}
          checked={!!state.settings.getValue("advanced:admin_panel")}
          onChange={(on) => state.settings.setValue("advanced:admin_panel", on)}
        />
      </SettingsSection>

      <Show when={AVAILABLE_EXPERIMENTS.length}>
        <SettingsSection list title={<Trans>Experiments</Trans>}>
          <For each={AVAILABLE_EXPERIMENTS}>
            {(key) => (
              <SwitchRow
                title={EXPERIMENTS[key].title}
                description={EXPERIMENTS[key].description}
                checked={state.experiments.isEnabled(key)}
                onChange={(on) => state.experiments.setEnabled(key, on)}
              />
            )}
          </For>
        </SettingsSection>
      </Show>
    </SettingsPage>
  );
}
