import { createSignal, JSX, onMount, Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import {
  Hint,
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
    discordRpc: () => set({ discordRpc: !config().discordRpc }),
    spellchecker: () => set({ spellchecker: !config().spellchecker }),
    hardwareAcceleration: () =>
      set({ hardwareAcceleration: !config().hardwareAcceleration }),
  };

  function ConfigSwitch<K extends keyof Omit<DesktopConfig, "windowState">>(
    key: K,
    title: JSX.Element,
    description: JSX.Element,
  ) {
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

      <SettingsSection list title={<Trans>Other</Trans>}>
        {ConfigSwitch(
          "discordRpc",
          <Trans>Discord RPC</Trans>,
          <Trans>Show your Stoyak status in Discord rich presence.</Trans>,
        )}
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
