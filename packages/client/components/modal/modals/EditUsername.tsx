import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

const MAX_LENGTH = 32;

/**
 * Change account username
 *
 * zz: redesigned inputs; the tag sits after the name like in AddFriend,
 * the counter moves into the hint line
 */
export function EditUsernameModal(
  props: DialogProps & Modals & { type: "edit_username" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  // we don't expect it to change nor want it to
  // eslint-disable-next-line solid/reactivity
  const [username, setUsername] = createSignal(props.client.user!.username);
  const [currentPassword, setCurrentPassword] = createSignal("");
  const [pending, setPending] = createSignal(false);

  const canSubmit = () => !!username() && !!currentPassword() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      const previousDiscriminator = props.client.user!.discriminator;
      await props.client.user!.changeUsername(username(), currentPassword());

      props.onClose();

      if (props.client.user!.discriminator !== previousDiscriminator) {
        // open modal alerting user that discirminator changed
        // or just open a modal anyways with new uname?
        alert(
          // temporary solution
          `Your discriminator changed to ${props.client.user!.discriminator}`,
        );
      }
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
      title={<Trans>Change username</Trans>}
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
        <DialogField
          label={<Trans>Username</Trans>}
          hint={`${username().length}/${MAX_LENGTH}`}
        >
          <div class={row}>
            <TextInput
              name="username"
              autofocus
              autocomplete="username"
              required
              minlength={1}
              maxlength={MAX_LENGTH}
              value={username()}
              onInput={(e) => setUsername(e.currentTarget.value)}
            />
            <span class={tag}>#{props.client.user!.discriminator}</span>
          </div>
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

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
});

// zz: the fixed tag, read-only, in the outline grey like AddFriend's "#"
const tag = css({
  flexShrink: 0,
  fontSize: "14px",
  fontVariantNumeric: "tabular-nums",
  color: "var(--md-sys-color-outline)",
});
