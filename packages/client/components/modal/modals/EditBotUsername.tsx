import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Change bot username
 *
 * zz: redesigned input with the fixed #tag next to it (as in AddFriend)
 */
export function EditBotUsernameModal(
  props: DialogProps & Modals & { type: "edit_bot_username" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  // `username` won't change until after editing it
  // eslint-disable-next-line solid/reactivity
  const [username, setUsername] = createSignal(props.bot.user!.username);
  const [pending, setPending] = createSignal(false);
  const canSubmit = () => username().length >= 1 && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      await props.bot.edit({
        name: username(),
      });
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
      title={<Trans>Change bot username</Trans>}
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
        <DialogField label={<Trans>Username</Trans>}>
          <div class={row}>
            <TextInput
              name="username"
              autofocus
              required
              minlength={1}
              maxlength={32}
              placeholder={t`Username`}
              value={username()}
              onInput={(e) => setUsername(e.currentTarget.value)}
            />
            <span class={tag}>#{props.bot.user!.discriminator}</span>
          </div>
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

const tag = css({
  flexShrink: 0,
  fontSize: "14px",
  fontVariantNumeric: "tabular-nums",
  color: "var(--md-sys-color-outline)",
});
