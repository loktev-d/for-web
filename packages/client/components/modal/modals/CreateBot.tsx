import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Create a new bot
 *
 * zz: redesigned input; the stoat.chat community guidelines line is
 * dropped like in CreateServer, this is our own instance
 */
export function CreateBotModal(
  props: DialogProps & Modals & { type: "create_bot" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const [username, setUsername] = createSignal("");
  const [pending, setPending] = createSignal(false);
  // minlength 2, maxlength 32 (maxlength on the input)
  const canSubmit = () => username().length >= 2 && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      const bot = await props.client.bots.createBot(username());

      props.onCreate(bot);
      props.onClose();
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Create a new bot</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Close</Trans> },
        {
          text: <Trans>Create</Trans>,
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
          <TextInput
            name="username"
            autofocus
            required
            minlength={2}
            maxlength={32}
            placeholder={t`Username`}
            value={username()}
            onInput={(e) => setUsername(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
