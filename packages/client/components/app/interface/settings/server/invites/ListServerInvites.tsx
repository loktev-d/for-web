import { For, Match, Show, Switch } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Channel, Server, ServerInvite } from "@stoat/lib";
import { useQuery, useQueryClient } from "@tanstack/solid-query";
import { css } from "styled-system/css";

import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { getInviteLink } from "@revolt/modal/modals/CreateInvite";
import { Avatar, CircularProgress, Symbol } from "@revolt/ui";

import {
  ActionButton,
  ButtonRow,
  Hint,
  IconAction,
  SettingsPage,
  SettingsSection,
} from "../../user/voice/controls";
import { EntityRow } from "../controls";

/**
 * List and invalidate server invites
 *
 * zz: create button on top, then 52px rows: creator, code, channel
 */
export function ListServerInvites(props: { server: Server }) {
  const { t } = useLingui();
  const client = useQueryClient();
  const instance = useInstance();
  const { showError, openModal } = useModals();
  const query = useQuery(() => ({
    queryKey: ["invites", props.server.id],
    queryFn: () => props.server.fetchInvites() as Promise<ServerInvite[]>,
  }));

  const defaultChannel = () =>
    (props.server.defaultChannel || props.server.channels[0]) as
      | Channel
      | undefined;

  async function deleteInvite(invite: ServerInvite) {
    try {
      await invite.delete();
      client.setQueryData(
        ["invites", props.server.id],
        query.data!.filter((entry) => entry.id !== invite.id),
      );
    } catch (error) {
      showError(error);
    }
  }

  async function createInvite() {
    const channel = defaultChannel();
    if (channel) openModal({ type: "create_invite", channel });
  }

  return (
    <SettingsPage>
      <ButtonRow>
        <ActionButton
          variant="primary"
          disabled={!defaultChannel()}
          onClick={createInvite}
        >
          <Trans>Create invite</Trans>
        </ActionButton>
        <Show when={!defaultChannel()}>
          <Hint>
            <Trans>Create a channel before inviting others!</Trans>
          </Hint>
        </Show>
      </ButtonRow>

      <SettingsSection list title={<Trans>Active invites</Trans>}>
        <Switch>
          <Match when={query.isLoading}>
            <CircularProgress />
          </Match>
          <Match when={query.data?.length === 0}>
            <Hint>
              <Trans>No invites yet.</Trans>
            </Hint>
          </Match>
          <Match when={query.data}>
            <For each={query.data}>
              {(item) => (
                <EntityRow
                  media={
                    <Avatar
                      src={item.creator?.animatedAvatarURL}
                      fallback={item.creator?.displayName}
                      size={32}
                    />
                  }
                  title={<span class={code}>{item.id}</span>}
                  description={
                    <>
                      <Show when={item.channel}>#{item.channel!.name} · </Show>
                      {item.creator?.displayName ?? t`Unknown User`}
                    </>
                  }
                  trailing={
                    <>
                      <IconAction
                        label={t`Copy invite link`}
                        onClick={() =>
                          navigator.clipboard.writeText(
                            getInviteLink(item.id, instance),
                          )
                        }
                      >
                        <Symbol size={18}>content_copy</Symbol>
                      </IconAction>
                      <IconAction
                        label={t`Delete Invite`}
                        onClick={() => deleteInvite(item)}
                      >
                        <Symbol size={18}>delete</Symbol>
                      </IconAction>
                    </>
                  }
                />
              )}
            </For>
          </Match>
        </Switch>
      </SettingsSection>
    </SettingsPage>
  );
}

const code = css({
  fontFamily: "var(--fonts-monospace)",
  letterSpacing: "0.02em",
});
