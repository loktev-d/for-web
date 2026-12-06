import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { MFATicket } from "@stoat/lib";
import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Change account email address
 *
 * zz: redesigned inputs
 */
export function EditEmailModal(
  props: DialogProps & Modals & { type: "edit_email" },
) {
  const { t } = useLingui();
  const { showError, mfaFlow } = useModals();

  const [email, setEmail] = createSignal("");
  const [currentPassword, setCurrentPassword] = createSignal("");
  const [pending, setPending] = createSignal(false);

  const canSubmit = () => !!email() && !!currentPassword() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      const mfa = await props.client.account.mfa();

      let ticket: MFATicket | undefined;
      if (mfa.authenticatorEnabled) {
        ticket = await mfaFlow(mfa);
        // User canceled the MFA flow.
        if (!ticket) {
          return;
        }
      }

      await props.client.account.changeEmail(
        email(),
        currentPassword(),
        ticket,
      );

      props.onClose();
    } catch (err) {
      showError(err);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Change login email</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Close</Trans> },
        {
          text: <Trans>Send email</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          isDisabled: !canSubmit(),
        },
      ]}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogField label={<Trans>Email</Trans>}>
          <TextInput
            name="email"
            type="email"
            autofocus
            autocomplete="email"
            required
            placeholder={t`someone@example.com`}
            value={email()}
            onInput={(e) => setEmail(e.currentTarget.value)}
          />
        </DialogField>
        <DialogField label={<Trans>Current Password</Trans>}>
          <TextInput
            name="currentPassword"
            type="password"
            autocomplete="current-password"
            required
            placeholder={t`Enter your current password...`}
            value={currentPassword()}
            onInput={(e) => setCurrentPassword(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
