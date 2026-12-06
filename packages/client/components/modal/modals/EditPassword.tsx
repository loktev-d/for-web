import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps, useSnackbar } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Change account password
 *
 * zz: redesigned inputs
 */
export function EditPasswordModal(
  props: DialogProps & Modals & { type: "edit_password" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const snackbar = useSnackbar();

  const [password, setPassword] = createSignal("");
  const [currentPassword, setCurrentPassword] = createSignal("");
  const [pending, setPending] = createSignal(false);

  const canSubmit = () => !!password() && !!currentPassword() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      await props.client.account.changePassword(password(), currentPassword());

      snackbar.show({ message: t`Password changed successfully.` });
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
      title={<Trans>Change login password</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Close</Trans> },
        {
          text: <Trans>Change</Trans>,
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
        <DialogField label={<Trans>New Password</Trans>}>
          <TextInput
            name="password"
            type="password"
            autofocus
            autocomplete="new-password"
            required
            placeholder={t`Enter a new password.`}
            value={password()}
            onInput={(e) => setPassword(e.currentTarget.value)}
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
