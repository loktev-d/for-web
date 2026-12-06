import { createMemo, createSignal, Match, Show, Switch } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { useClient, useClientLifecycle } from "@revolt/client";
import {
  createMfaResource,
  createOwnProfileResource,
} from "@revolt/client/resources";
import { useModals } from "@revolt/modal";
import { useSnackbar } from "@revolt/ui";

import { useSettingsNavigation } from "../Settings";
import { UserSummary } from "./account/index";
import {
  ActionButton,
  ButtonRow,
  Card,
  ListRow,
  RowText,
  SettingsPage,
  SettingsSection,
} from "./voice/controls";

/**
 * zz: "Sign-in & Security", laid out like the VoiceSettings mockup
 */
export function MyAccount(props: { onClose?: () => void }) {
  const client = useClient();
  const profile = createOwnProfileResource();
  const { navigate } = useSettingsNavigation();

  return (
    <SettingsPage>
      <UserSummary
        user={client().user!}
        bannerUrl={profile.data?.animatedBannerURL}
        onEdit={() => navigate("profile")}
        showBadges
      />
      <EditAccount onClose={props.onClose} />
      <MultiFactorAuth />
      <ManageAccount />
    </SettingsPage>
  );
}

/**
 * Edit account details
 */
function EditAccount(props: { onClose?: () => void }) {
  const client = useClient();
  const { openModal } = useModals();
  const { stow } = useClientLifecycle();
  const [email, setEmail] = createSignal("•••••••••••@•••••••••••");

  return (
    <SettingsSection list title={<Trans>Sign-in</Trans>}>
      <ListRow
        title={<Trans>Username</Trans>}
        description={client().user?.username}
        trailing={
          <ActionButton
            size="sm"
            onClick={() =>
              openModal({ type: "edit_username", client: client() })
            }
          >
            <Trans>Change</Trans>
          </ActionButton>
        }
      />
      <ListRow
        title={<Trans>Email</Trans>}
        description={email()}
        trailing={
          <>
            <Show when={email().startsWith("•")}>
              <ActionButton
                size="sm"
                variant="quiet"
                onClick={() => client().account.fetchEmail().then(setEmail)}
              >
                <Trans>Show</Trans>
              </ActionButton>
            </Show>
            <ActionButton
              size="sm"
              onClick={() =>
                openModal({ type: "edit_email", client: client() })
              }
            >
              <Trans>Change</Trans>
            </ActionButton>
          </>
        }
      />
      <ListRow
        title={<Trans>Password</Trans>}
        description="•••••••••"
        trailing={
          <ActionButton
            size="sm"
            onClick={() =>
              openModal({ type: "edit_password", client: client() })
            }
          >
            <Trans>Change</Trans>
          </ActionButton>
        }
      />
      <ListRow
        title={<Trans>Add an account</Trans>}
        description={
          <Trans>Add an additional account login for fast-switching</Trans>
        }
        trailing={
          <ActionButton
            size="sm"
            onClick={() => {
              props.onClose?.();
              stow();
            }}
          >
            <Trans>Add</Trans>
          </ActionButton>
        }
      />
    </SettingsSection>
  );
}

/**
 * Multi-factor authentication
 */
function MultiFactorAuth() {
  const client = useClient();
  const mfa = createMfaResource();
  const snackbar = useSnackbar();
  const { t } = useLingui();
  const { openModal, mfaFlow, mfaEnableTOTP, showError } = useModals();

  /**
   * Show recovery codes
   */
  async function showRecoveryCodes() {
    const ticket = await mfaFlow(mfa.data!);

    ticket!.fetchRecoveryCodes().then((codes) =>
      openModal({
        type: "mfa_recovery",
        mfa: mfa.data!,
        codes,
      }),
    );
  }

  /**
   * Generate recovery codes
   */
  async function generateRecoveryCodes() {
    const ticket = await mfaFlow(mfa.data!);

    ticket!.generateRecoveryCodes().then((codes) =>
      openModal({
        type: "mfa_recovery",
        mfa: mfa.data!,
        codes,
      }),
    );
  }

  /**
   * Configure authenticator app
   */
  async function setupAuthenticatorApp() {
    const ticket = await mfaFlow(mfa.data!);
    if (!ticket) {
      snackbar.show({ message: t`MFA setup canceled.` });
      return;
    }
    const secret = await ticket!.generateAuthenticatorSecret();

    try {
      const enabled = await mfaEnableTOTP(
        secret,
        client().user!.username,
        (code) => mfa.data!.enableAuthenticator(code),
      );

      if (!enabled) {
        snackbar.show({ message: t`MFA setup canceled.` });
      }
    } catch (err) {
      if (err === "MFACancelled") {
        snackbar.show({ message: t`MFA setup canceled.` });
        return;
      }

      showError(err);
    }
  }

  /**
   * Disable authenticator app
   */
  function disableAuthenticatorApp() {
    mfaFlow(mfa.data!).then((ticket) => ticket!.disableAuthenticator());
  }

  return (
    <SettingsSection title={<Trans>Two-factor authentication</Trans>}>
      <Card>
        <RowText
          title={<Trans>Authenticator App</Trans>}
          description={
            <Trans>Configure one-time password authentication</Trans>
          }
        />
        <ButtonRow>
          <Switch
            fallback={
              <ActionButton
                size="sm"
                variant="primary"
                disabled={mfa.isLoading}
                onClick={setupAuthenticatorApp}
              >
                <Trans>Enable Authenticator</Trans>
              </ActionButton>
            }
          >
            <Match when={!mfa.isLoading && mfa.data?.authenticatorEnabled}>
              <ActionButton size="sm" onClick={disableAuthenticatorApp}>
                <Trans>Remove Authenticator</Trans>
              </ActionButton>
            </Match>
          </Switch>
        </ButtonRow>
      </Card>
      <Card>
        <RowText
          title={<Trans>Recovery Codes</Trans>}
          description={
            <Trans>
              Configure a way to get back into your account in case your 2FA is
              lost
            </Trans>
          }
        />
        <ButtonRow>
          <Switch
            fallback={
              <ActionButton
                size="sm"
                disabled={mfa.isLoading}
                onClick={generateRecoveryCodes}
              >
                <Trans>Generate Recovery Codes</Trans>
              </ActionButton>
            }
          >
            <Match when={!mfa.isLoading && mfa.data?.recoveryEnabled}>
              <ActionButton size="sm" onClick={showRecoveryCodes}>
                <Trans>View Recovery Codes</Trans>
              </ActionButton>
              <ActionButton
                size="sm"
                variant="quiet"
                onClick={generateRecoveryCodes}
              >
                <Trans>Reset Recovery Codes</Trans>
              </ActionButton>
            </Match>
          </Switch>
        </ButtonRow>
      </Card>
    </SettingsSection>
  );
}

/**
 * Manage account
 */
function ManageAccount() {
  const client = useClient();
  const mfa = createMfaResource();
  const { mfaFlow } = useModals();
  const { logout } = useClientLifecycle();

  const stillOwnServers = createMemo(
    () =>
      client().servers.filter((server) => server.owner?.self || false).length >
      0,
  );

  /**
   * Disable account
   */
  function disableAccount() {
    mfaFlow(mfa.data!).then((ticket) =>
      ticket!.disableAccount().then(() => logout()),
    );
  }

  /**
   * Delete account
   */
  function deleteAccount() {
    mfaFlow(mfa.data!).then((ticket) =>
      ticket!.deleteAccount().then(() => logout()),
    );
  }

  return (
    <SettingsSection list title={<Trans>Danger zone</Trans>}>
      <ListRow
        title={<Trans>Disable Account</Trans>}
        description={
          <Trans>
            You won't be able to access your account unless you contact support
            - however, your data will not be deleted.
          </Trans>
        }
        trailing={
          <ActionButton
            size="sm"
            variant="quiet"
            disabled={mfa.isLoading}
            onClick={disableAccount}
          >
            <Trans>Disable</Trans>
          </ActionButton>
        }
      />
      <ListRow
        title={<Trans>Delete Account</Trans>}
        description={
          <Switch
            fallback={
              <Trans>
                Your account and all of your data (including your messages and
                friends list) will be queued for deletion. A confirmation email
                will be sent - you can cancel this within 7 days by contacting
                support.
              </Trans>
            }
          >
            <Match when={stillOwnServers()}>
              <Trans>
                Cannot delete account until servers are deleted or transferred
              </Trans>
            </Match>
          </Switch>
        }
        trailing={
          <ActionButton
            size="sm"
            variant="danger"
            disabled={mfa.isLoading || stillOwnServers()}
            onClick={deleteAccount}
          >
            <Trans>Delete</Trans>
          </ActionButton>
        }
      />
    </SettingsSection>
  );
}
