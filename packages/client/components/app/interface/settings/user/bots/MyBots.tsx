import { ErrorBoundary, For, Show, Suspense } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import { useClient } from "@revolt/client";
import { createOwnBotsResource } from "@revolt/client/resources";
import { useModals } from "@revolt/modal";
import { Avatar, CircularProgress, Symbol } from "@revolt/ui";

import { useSettingsNavigation } from "../../Settings";
import {
  ActionButton,
  ButtonRow,
  Hint,
  ListRow,
  SettingsPage,
  SettingsSection,
} from "../voice/controls";

/**
 * zz: "My Bots", laid out like the VoiceSettings mockup
 */
export function MyBots() {
  return (
    <SettingsPage>
      <CreateBot />
      <ListBots />
    </SettingsPage>
  );
}

/**
 * Prompt to create a new bot
 */
function CreateBot() {
  const client = useClient();
  const { openModal } = useModals();
  const { navigate } = useSettingsNavigation();

  return (
    <SettingsSection title={<Trans>New bot</Trans>}>
      <ButtonRow>
        <ActionButton
          variant="primary"
          onClick={() =>
            openModal({
              type: "create_bot",
              client: client(),
              onCreate(bot) {
                navigate(`bots/${bot.id}`);
              },
            })
          }
        >
          <Trans>Create Bot</Trans>
        </ActionButton>
        <ActionButton
          variant="quiet"
          onClick={() => window.open("https://developers.stoat.chat", "_blank")}
        >
          <Trans>Developer Documentation</Trans>
          <Symbol size={16}>open_in_new</Symbol>
        </ActionButton>
      </ButtonRow>
      <Hint>
        <Trans>
          You agree that your bot is subject to the Acceptable Usage Policy.
        </Trans>
      </Hint>
    </SettingsSection>
  );
}

/**
 * List owned bots by current user
 */
function ListBots() {
  const { navigate } = useSettingsNavigation();
  const bots = createOwnBotsResource();

  return (
    <ErrorBoundary fallback="Failed to load bots...">
      <Suspense fallback={<CircularProgress />}>
        <Show when={bots.data?.length}>
          <SettingsSection list title={<Trans>My Bots</Trans>}>
            <For each={bots.data}>
              {(bot) => (
                <ListRow
                  bareIcon
                  icon={
                    <Avatar
                      src={bot.user!.animatedAvatarURL}
                      size={40}
                      fallback={bot.user!.displayName}
                    />
                  }
                  title={bot.user!.displayName}
                  description={`${bot.user!.username}#${bot.user!.discriminator}`}
                  trailing={<Symbol size={20}>chevron_right</Symbol>}
                  onClick={() => navigate(`bots/${bot.id}`)}
                />
              )}
            </For>
          </SettingsSection>
        </Show>
      </Suspense>
    </ErrorBoundary>
  );
}
