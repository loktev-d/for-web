import { For, Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import { useClient } from "@revolt/client";
import { createOwnProfileResource } from "@revolt/client/resources";
import { useModals } from "@revolt/modal";
import { Avatar, Symbol } from "@revolt/ui";

import { UserSummary } from "../account/index";
import {
  Hint,
  ListRow,
  SettingsPage,
  SettingsSection,
} from "../voice/controls";

import { UserProfileEditor } from "./UserProfileEditor";

/**
 * zz: "Profile", laid out like the VoiceSettings mockup
 */
export function EditProfile() {
  const client = useClient();
  const { openModal } = useModals();
  const profile = createOwnProfileResource();

  return (
    <SettingsPage>
      <UserSummary
        user={client().user!}
        bannerUrl={profile.data?.animatedBannerURL}
      />

      <SettingsSection title={<Trans>Edit Global Profile</Trans>}>
        <UserProfileEditor user={client().user!} profile={profile.data} />
      </SettingsSection>

      <Show when={client().servers.size()}>
        <SettingsSection list title={<Trans>Server Identities</Trans>}>
          <Hint>
            <Trans>Change your profile per-server</Trans>
          </Hint>
          <For each={client().servers.toList()}>
            {(server) => (
              <ListRow
                bareIcon
                icon={
                  <Avatar
                    src={server.animatedIconURL}
                    size={40}
                    fallback={server.name}
                  />
                }
                title={server.name}
                trailing={<Symbol size={20}>chevron_right</Symbol>}
                onClick={() =>
                  openModal({
                    type: "server_identity",
                    member: server.member!,
                  })
                }
              />
            )}
          </For>
        </SettingsSection>
      </Show>
    </SettingsPage>
  );
}
