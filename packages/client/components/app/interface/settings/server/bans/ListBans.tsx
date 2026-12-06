import { For, Match, Show, Switch, createMemo, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Server, ServerBan } from "@stoat/lib";
import { useQuery, useQueryClient } from "@tanstack/solid-query";

import { useModals } from "@revolt/modal";
import { Avatar, CircularProgress } from "@revolt/ui";

import {
  ActionButton,
  ButtonRow,
  FieldGrid,
  Hint,
  SettingsPage,
  SettingsSection,
  TextInput,
} from "../../user/voice/controls";
import { EntityRow } from "../controls";

/** zz: rows rendered at once, more on "Show more" */
const PAGE_SIZE = 50;

/**
 * List and invalidate server bans
 *
 * zz: two filter inputs, then 52px rows: avatar, name, reason, unban
 */
export function ListServerBans(props: { server: Server }) {
  const { t } = useLingui();
  const client = useQueryClient();
  const { showError } = useModals();

  const query = useQuery(() => ({
    queryKey: ["bans", props.server.id],
    queryFn: () => props.server.fetchBans() as Promise<ServerBan[]>,
  }));

  async function pardon(ban: ServerBan) {
    try {
      await ban.pardon();
      client.setQueryData(
        ["bans", props.server.id],
        query.data!.filter((entry) => entry.id.user !== ban.id.user),
      );
    } catch (error) {
      showError(error);
    }
  }

  const [filterName, setFilterName] = createSignal("");
  const [filterDesc, setFilterDesc] = createSignal("");
  const [shown, setShown] = createSignal(PAGE_SIZE);

  const data = createMemo(() => {
    if (query.data) {
      const name = filterName().toLowerCase(),
        desc = filterDesc().toLowerCase();

      if (name || desc) {
        return query.data.filter(
          (entry) =>
            (entry.user?.username ?? "").toLowerCase().includes(name) &&
            (entry.reason ?? "").toLowerCase().includes(desc),
        );
      }

      return query.data;
    }
  });

  return (
    <SettingsPage>
      <Switch>
        <Match when={query.isLoading}>
          <CircularProgress />
        </Match>
        <Match when={query.data?.length === 0}>
          <Hint>
            <Trans>No one is banned from this server.</Trans>
          </Hint>
        </Match>
        <Match when={query.data}>
          <FieldGrid>
            <TextInput
              type="search"
              placeholder={t`User`}
              aria-label={t`User`}
              value={filterName()}
              onInput={(e) => {
                setFilterName(e.currentTarget.value);
                setShown(PAGE_SIZE);
              }}
            />
            <TextInput
              type="search"
              placeholder={t`Reason`}
              aria-label={t`Reason`}
              value={filterDesc()}
              onInput={(e) => {
                setFilterDesc(e.currentTarget.value);
                setShown(PAGE_SIZE);
              }}
            />
          </FieldGrid>

          <SettingsSection
            list
            title={<Trans>Banned users · {query.data!.length}</Trans>}
          >
            <Show
              when={data()!.length}
              fallback={
                <Hint>
                  <Trans>Nothing found</Trans>
                </Hint>
              }
            >
              <For each={data()!.slice(0, shown())}>
                {(item) => (
                  <EntityRow
                    media={
                      <Avatar
                        src={item.user?.avatar?.previewUrl}
                        fallback={item.user?.username}
                        size={32}
                      />
                    }
                    title={
                      <Show when={item.user} fallback={item.id.user}>
                        {item.user!.username}#{item.user!.discriminator}
                      </Show>
                    }
                    description={item.reason || t`No reason given`}
                    trailing={
                      <ActionButton
                        size="sm"
                        variant="quiet"
                        title={t`Pardon User`}
                        onClick={() => pardon(item)}
                      >
                        <Trans>Unban</Trans>
                      </ActionButton>
                    }
                  />
                )}
              </For>
            </Show>
          </SettingsSection>

          <Show when={data()!.length > shown()}>
            <ButtonRow>
              <ActionButton
                variant="quiet"
                onClick={() => setShown((count) => count + PAGE_SIZE)}
              >
                <Trans>Show more</Trans>
              </ActionButton>
            </ButtonRow>
          </Show>
        </Match>
      </Switch>
    </SettingsPage>
  );
}
