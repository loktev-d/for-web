import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Modal for renaming session
 *
 * zz: redesigned input
 */
export function RenameSessionModal(
  props: DialogProps & Modals & { type: "rename_session" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  // eslint-disable-next-line solid/reactivity
  const [name, setName] = createSignal(props.session.name);
  const [pending, setPending] = createSignal(false);

  const canSubmit = () => !!name() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      await props.session.rename(name());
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
      title={<Trans>Rename Session</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Rename</Trans>,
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
        {/* TODO: the length should probably be limited here, I couldn't find the server-side validator */}
        <DialogField label={<Trans>Name</Trans>}>
          <TextInput
            name="name"
            autofocus
            autocomplete="off"
            required
            placeholder={t`Enter a new name for this session`}
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
