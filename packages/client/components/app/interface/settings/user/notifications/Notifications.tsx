import { Trans } from "@lingui/solid/macro";
import { Show } from "solid-js";

import { useNotifications } from "@revolt/client";
import { useState } from "@revolt/state";

import { SettingsPage, SettingsSection, SwitchRow } from "../voice/controls";

import Sounds from "./Sounds";

/**
 * zz: "Notifications", laid out like the VoiceSettings mockup
 */
export default function Notifications(props: { isDesktop: boolean }) {
  const { settings } = useState();

  const { toggleNotificationPermission, togglePushPermission } =
    useNotifications();

  return (
    <SettingsPage>
      <Show
        when={
          settings.desktopNotificationsState !== "unsupported" ||
          !props.isDesktop
        }
      >
        <SettingsSection list title={<Trans>Notifications</Trans>}>
          <Show when={settings.desktopNotificationsState !== "unsupported"}>
            <SwitchRow
              title={<Trans>Enable Desktop Notifications</Trans>}
              description={
                props.isDesktop ? (
                  <Trans>
                    Receive notifications while the app is open and in the
                    background.
                  </Trans>
                ) : (
                  <Trans>Receive notifications while the tab is open.</Trans>
                )
              }
              checked={settings.desktopNotificationsState === "allowed"}
              onChange={() => toggleNotificationPermission(true)}
            />
          </Show>
          <Show when={!props.isDesktop}>
            <SwitchRow
              title={<Trans>Enable Push Notifications</Trans>}
              description={
                <Trans>
                  Receive push notifications while the app is closed.
                </Trans>
              }
              checked={settings.pushNotificationsState === "allowed"}
              onChange={() => togglePushPermission(true)}
            />
          </Show>
        </SettingsSection>
      </Show>
      <Sounds />
    </SettingsPage>
  );
}
