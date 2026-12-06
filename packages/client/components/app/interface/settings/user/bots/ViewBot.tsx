import { Trans, useLingui } from "@lingui/solid/macro";
import { IFormControl } from "solid-forms";

import { Bot } from "@stoat/lib";

import { createProfileResource } from "@revolt/client/resources";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { useSnackbar } from "@revolt/ui";

import { useSettingsNavigation } from "../../Settings";
import { Discoverable } from "../../shared/Discoverable";
import { UserSummary } from "../account/index";
import { UserProfileEditor } from "../profile/UserProfileEditor";
import {
  ActionButton,
  ButtonRow,
  ListRow,
  SettingsPage,
  SettingsSection,
  SwitchRow,
} from "../voice/controls";

/**
 * zz: one bot, laid out like the VoiceSettings mockup
 */
export function ViewBot(props: { bot: Bot }) {
  // `bot` will never change, so we don't care about reactivity here
  // eslint-disable-next-line solid/reactivity
  const profile = createProfileResource(props.bot.user!);
  const instance = useInstance();
  const { openModal } = useModals();
  const snackbar = useSnackbar();
  const { t } = useLingui();
  const { navigate } = useSettingsNavigation();

  function copy(text: string, message: string) {
    navigator.clipboard.writeText(text);
    snackbar.show({ message, placement: "bottom", closeable: true });
  }

  return (
    <SettingsPage>
      <UserSummary
        user={props.bot.user!}
        showBadges
        bannerUrl={profile.data?.animatedBannerURL}
      />

      <SettingsSection title={<Trans>Profile</Trans>}>
        <UserProfileEditor
          user={props.bot.user!}
          profile={profile.data}
          attach={[
            {
              name: "public",
              value: props.bot.public,
            },
          ]}
          onSubmit={(g) => {
            props.bot.edit({
              public: (g.controls["public"] as IFormControl<boolean>).value,
            });
          }}
          onReset={(g) => {
            (g.controls["public"] as IFormControl<boolean>).setValue(
              props.bot.public || false,
            );
          }}
        >
          {(g) => {
            const control = g.controls["public"] as IFormControl<boolean>;
            return (
              <SwitchRow
                title={<Trans>Allow others to invite your bot</Trans>}
                checked={!!control.value}
                onChange={(on) => {
                  control.setValue(on);
                  control.markDirty(true);
                }}
              />
            );
          }}
        </UserProfileEditor>
      </SettingsSection>

      <SettingsSection list title={<Trans>Token & username</Trans>}>
        <ListRow
          title={<Trans>Reset Token</Trans>}
          description={
            <Trans>Generate a new token if it gets lost or compromised</Trans>
          }
          trailing={
            <ActionButton
              size="sm"
              onClick={() =>
                openModal({ type: "reset_bot_token", bot: props.bot })
              }
            >
              <Trans>Reset</Trans>
            </ActionButton>
          }
        />
        <ListRow
          title={<Trans>Change Username</Trans>}
          description={<Trans>Change this bot's username</Trans>}
          trailing={
            <ActionButton
              size="sm"
              onClick={() =>
                openModal({ type: "edit_bot_username", bot: props.bot })
              }
            >
              <Trans>Change</Trans>
            </ActionButton>
          }
        />
      </SettingsSection>

      <SettingsSection title={<Trans>Invite & copy</Trans>}>
        <ButtonRow>
          <ActionButton
            variant="primary"
            onClick={() =>
              openModal({
                type: "add_bot",
                invite: props.bot.publicBot,
              })
            }
          >
            <Trans>Invite Bot</Trans>
          </ActionButton>
          <ActionButton
            onClick={() =>
              copy(
                instance.href(`/bot/${props.bot.id}`),
                t`Invite URL copied to clipboard`,
              )
            }
          >
            <Trans>Copy Invite URL</Trans>
          </ActionButton>
          <ActionButton
            onClick={() => copy(props.bot.id, t`ID copied to clipboard`)}
          >
            <Trans>Copy ID</Trans>
          </ActionButton>
          <ActionButton
            onClick={() => copy(props.bot.token, t`Token copied to clipboard`)}
          >
            <Trans>Copy Token</Trans>
          </ActionButton>
        </ButtonRow>
      </SettingsSection>

      <Discoverable discoverable={props.bot} />

      <SettingsSection title={<Trans>Danger zone</Trans>}>
        <ButtonRow>
          <ActionButton
            variant="danger"
            onClick={() =>
              openModal({
                type: "delete_bot",
                bot: props.bot,
                onDelete: () => navigate("bots"),
              })
            }
          >
            <Trans>Delete Bot</Trans>
          </ActionButton>
        </ButtonRow>
      </SettingsSection>
    </SettingsPage>
  );
}
