import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

const MAX_LENGTH = 128;

/**
 * Modal for editing user's custom status
 *
 * zz: redesigned input, the counter moves into the hint line
 */
export function CustomStatusModal(
  props: DialogProps & Modals & { type: "custom_status" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  // eslint-disable-next-line solid/reactivity
  const [text, setText] = createSignal(props.client.user?.status?.text ?? "");
  const [pending, setPending] = createSignal(false);

  async function onSubmit() {
    if (pending()) return;
    setPending(true);
    try {
      await props.client.user!.edit({
        status: {
          ...props.client.user?.status,
          text: text().trim().length > 0 ? text() : undefined,
        },
      });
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
      title={<Trans>Set your status</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Close</Trans> },
        {
          text: <Trans>Save</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          isDisabled: pending(),
        },
      ]}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogField
          label={<Trans>Custom status</Trans>}
          hint={`${text().length}/${MAX_LENGTH}`}
        >
          <TextInput
            name="text"
            autofocus
            autocomplete="off"
            maxlength={MAX_LENGTH}
            placeholder={t`Custom status`}
            value={text()}
            onInput={(e) => setText(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
