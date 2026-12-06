import { For, Show, createMemo, onMount } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import { useClient } from "@revolt/client";
import { useModals } from "@revolt/modal";
import { Avatar, Symbol } from "@revolt/ui";

import { ChannelSettingsProps } from "../../ChannelSettings";
import { useSettingsNavigation } from "../../Settings";
import {
  ActionButton,
  ButtonRow,
  ListRow,
  SettingsPage,
} from "../../user/voice/controls";
import { ListCard } from "../controls";

/**
 * zz: webhooks, laid out like My Bots: create button, then the webhooks
 * of this channel in a card
 */
export function WebhooksList(props: ChannelSettingsProps) {
  const client = useClient();
  const { openModal } = useModals();
  const { navigate } = useSettingsNavigation();

  const webhooks = createMemo(() =>
    client().channelWebhooks.filter(
      (webhook) => webhook.channelId === props.channel.id,
    ),
  );

  // zz: the old `!webhooks.length` check was always true (a function's
  // length), so this always fetched; keep doing that
  onMount(() => props.channel.fetchWebhooks());

  return (
    <SettingsPage>
      <ButtonRow>
        <ActionButton
          variant="primary"
          onClick={() =>
            openModal({
              type: "create_webhook",
              channel: props.channel,
              callback(webhookId) {
                navigate(`webhooks/${webhookId}`);
              },
            })
          }
        >
          <Symbol size={18}>add</Symbol>
          <Trans>Create Webhook</Trans>
        </ActionButton>
      </ButtonRow>

      <Show when={webhooks().length}>
        <ListCard>
          <For each={webhooks()}>
            {(webhook) => (
              <ListRow
                bareIcon
                icon={
                  <Avatar
                    src={webhook.avatarURL}
                    fallback={webhook.name}
                    size={32}
                  />
                }
                title={webhook.name}
                description={webhook.id}
                trailing={<Symbol size={20}>chevron_right</Symbol>}
                onClick={() => navigate(`webhooks/${webhook.id}`)}
              />
            )}
          </For>
        </ListCard>
      </Show>
    </SettingsPage>
  );
}
