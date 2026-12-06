import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Create a new webhook in a channel
 *
 * zz: redesigned input
 */
export function CreateWebhookModal(
  props: DialogProps & Modals & { type: "create_webhook" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const [name, setName] = createSignal("");
  const [pending, setPending] = createSignal(false);
  const canSubmit = () => !!name().trim() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      const webhook = await props.channel.createWebhook(name().trim());

      props.onClose();
      props.callback(webhook.id);
    } catch (err) {
      showError(err);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      minWidth={440}
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Create a webhook</Trans>}
      actions={[
        { text: <Trans>Cancel</Trans> },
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
        <DialogField label={<Trans>Webhook Name</Trans>}>
          <TextInput
            name="name"
            autofocus
            maxlength={32}
            placeholder={t`Webhook Name`}
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
