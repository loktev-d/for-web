import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Modal to create a new server role
 *
 * zz: redesigned input
 */
export function CreateRoleModal(
  props: DialogProps & Modals & { type: "create_role" },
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
      const role = await props.server.createRole(name().trim());
      props.callback(role.id);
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
      title={<Trans>Create Role</Trans>}
      minWidth={440}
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
        <DialogField label={<Trans>Role Name</Trans>}>
          <TextInput
            name="name"
            autofocus
            maxlength={32}
            placeholder={t`Role Name`}
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
