import { createSignal, For, JSX, onMount, Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { nativeActivity } from "@revolt/client/activity";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import {
  ActionButton,
  Hint,
  ListRow,
  SettingsPage,
  SettingsSection,
  SwitchRow,
} from "./voice/controls";

declare type DesktopConfig = {
  firstLaunch: boolean;
  customFrame: boolean;
  minimiseToTray: boolean;
  startMinimisedToTray: boolean;
  spellchecker: boolean;
  hardwareAcceleration: boolean;
  discordRpc: boolean;
  /** zz: since Stoyak 0.2.0 */
  activity?: boolean;
  activityDetails?: boolean;
  activityHidden?: string[];
  /** zz: since Stoyak 0.3.0 */
  overlay?: boolean;
  overlayWithoutGame?: boolean;
  overlaySpeakingOnly?: boolean;
  overlayNames?: "always" | "speaking" | "never";
  overlayAvatarSize?: "large" | "small";
  overlayOpacity?: number;
  overlayHotkey?: string;
  overlayPosition?: { x: number; y: number } | null;
  windowState: {
    isMaximised: boolean;
  };
};

declare global {
  interface Window {
    native: {
      versions: {
        node(): string;
        chrome(): string;
        electron(): string;
        desktop(): string;
      };
      minimise(): void;
      maximise(): void;
      close(): void;
      onceScreenPicker(
        onScreenPick: (
          sources: {
            idx: number;
            name: string;
            isFullScreen: boolean;
            image?: string;
          }[],
        ) => void,
      ): void;
      screenPickerCallback(idx: number, audio: boolean): void;
      isWayland?(): Promise<boolean>;
      streamVisibility?(rects: number[][]): Promise<number[] | null>;
      /** zz: since Stoyak 0.2.0 */
      activity?: {
        get(): Promise<
          | import("@revolt/ui/components/features/profiles/Activity").UserActivity
          | null
        >;
        onChange(
          callback: (
            activity:
              | import("@revolt/ui/components/features/profiles/Activity").UserActivity
              | null,
          ) => void,
        ): void;
      };
      /** zz: since Stoyak 0.3.0 */
      overlay?: {
        update(
          state: import("@revolt/client/overlay").OverlayState | null,
        ): void;
        onAction(callback: (action: string) => void): void;
      };
    };

    desktopConfig: {
      // Desktop config can be undefined when the app just starts
      // Fix landing in for-desktop#352 but this undefined asserts handling it.
      get(): DesktopConfig | undefined;
      set(config: Partial<DesktopConfig>): void;
      getAutostart(): Promise<boolean>;
      setAutostart(value: boolean): Promise<boolean>;
    };
  }
}

/**
 * Desktop Configuration Page
 */
export default function Native() {
  const { t } = useLingui();
  const [autostart, setAutostart] = createSignal(false);
  // Type assertion is here because we can be certain the desktop config is
  // defined by time the user gets to the settings page.
  const [config, setConfig] = createSignal(window.desktopConfig.get()!);

  function set(config: Partial<DesktopConfig>) {
    window.desktopConfig.set(config);
    setConfig((conf) => ({ ...conf, ...config }));
  }

  onMount(async () => {
    const value = await window.desktopConfig.getAutostart();
    setAutostart(value);
  });

  async function toggleAutostart() {
    const newValue = !autostart();
    const savedValue = await window.desktopConfig.setAutostart(newValue);
    setAutostart(savedValue);
  }

  const toggles: Partial<Record<keyof DesktopConfig, () => void>> = {
    minimiseToTray: () => set({ minimiseToTray: !config().minimiseToTray }),
    startMinimisedToTray: () =>
      set({ startMinimisedToTray: !config().startMinimisedToTray }),
    customFrame: () => set({ customFrame: !config().customFrame }),
    activity: () => set({ activity: !config().activity }),
    activityDetails: () => set({ activityDetails: !config().activityDetails }),
    spellchecker: () => set({ spellchecker: !config().spellchecker }),
    hardwareAcceleration: () =>
      set({ hardwareAcceleration: !config().hardwareAcceleration }),
  };

  const hidden = () => config().activityHidden ?? [];

  function ConfigSwitch<
    K extends keyof Omit<
      DesktopConfig,
      | "windowState"
      | "activityHidden"
      | "overlayPosition"
      | "overlayNames"
      | "overlayAvatarSize"
      | "overlayOpacity"
      | "overlayHotkey"
    >,
  >(key: K, title: JSX.Element, description: JSX.Element) {
    return (
      <SwitchRow
        title={title}
        description={description}
        checked={!!config()[key]}
        onChange={() => toggles[key]?.()}
      />
    );
  }

  return (
    <SettingsPage>
      <SettingsSection list title={<Trans>Startup</Trans>}>
        <SwitchRow
          title={<Trans>Start with Computer</Trans>}
          description={
            <Trans>Launch Stoyak when you log into your computer.</Trans>
          }
          checked={autostart()}
          onChange={toggleAutostart}
        />
        <Show when={autostart()}>
          {ConfigSwitch(
            "startMinimisedToTray",
            <Trans>Start Minimised to Tray</Trans>,
            <Trans>Stoyak will start in the system tray.</Trans>,
          )}
        </Show>
      </SettingsSection>

      <SettingsSection list title={<Trans>Window</Trans>}>
        {ConfigSwitch(
          "minimiseToTray",
          <Trans>Minimise to Tray</Trans>,
          <Trans>Instead of closing, Stoyak will hide in your tray.</Trans>,
        )}
        {ConfigSwitch(
          "customFrame",
          <Trans>Custom window frame</Trans>,
          <Trans>Let Stoyak use its own custom titlebar.</Trans>,
        )}
      </SettingsSection>

      {/* zz: game activity, Stoyak 0.2.0 and newer */}
      <Show when={config().activity !== undefined}>
        <SettingsSection list title={<Trans>Activity</Trans>}>
          {ConfigSwitch(
            "activity",
            <Trans>Show what I play</Trans>,
            <Trans>
              Friends see the game in your profile and next to your name. Stoyak
              finds games in the process list and takes Rich Presence from games
              that support Discord.
            </Trans>,
          )}
          <Show when={config().activity}>
            {ConfigSwitch(
              "activityDetails",
              <Trans>Details from the game</Trans>,
              <Trans>
                Map, mode, party and pictures, if the game sends them.
              </Trans>,
            )}
            <Show when={nativeActivity()}>
              {(activity) => (
                <ListRow
                  icon={<Symbol size={20}>sports_esports</Symbol>}
                  title={activity().name}
                  description={<Trans>Playing now</Trans>}
                  trailing={
                    <ActionButton
                      size="sm"
                      onClick={() =>
                        set({
                          activityHidden: [...hidden(), activity().name],
                        })
                      }
                    >
                      <Trans>Don't show</Trans>
                    </ActionButton>
                  }
                />
              )}
            </Show>
            <For each={hidden()}>
              {(name) => (
                <ListRow
                  icon={<Symbol size={20}>visibility_off</Symbol>}
                  title={name}
                  description={<Trans>Hidden</Trans>}
                  trailing={
                    <ActionButton
                      size="sm"
                      variant="quiet"
                      aria-label={t`Show ${name} again`}
                      onClick={() =>
                        set({
                          activityHidden: hidden().filter((n) => n !== name),
                        })
                      }
                    >
                      <Trans>Show</Trans>
                    </ActionButton>
                  }
                />
              )}
            </For>
          </Show>
        </SettingsSection>
      </Show>

      <SettingsSection list title={<Trans>Other</Trans>}>
        {ConfigSwitch(
          "spellchecker",
          <Trans>Spellchecker</Trans>,
          <Trans>Show corrections and suggestions as you type.</Trans>,
        )}
        {ConfigSwitch(
          "hardwareAcceleration",
          <Trans>Hardware Acceleration</Trans>,
          <Trans>Use the graphics card to improve performance.</Trans>,
        )}
      </SettingsSection>

      <Hint>
        <Trans>Stoyak for Desktop</Trans> · <Trans>Version:</Trans>{" "}
        {window.native.versions.desktop()}
      </Hint>
    </SettingsPage>
  );
}
