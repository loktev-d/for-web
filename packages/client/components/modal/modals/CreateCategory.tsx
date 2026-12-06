import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { ulid } from "ulid";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Modal to create a new category
 *
 * zz: redesigned input
 */
export function CreateCategoryModal(
  props: DialogProps & Modals & { type: "create_category" },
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
      await props.server.edit({
        categories: [
          ...(props.server.categories ?? []),
          {
            id: ulid(),
            title: name().trim(),
            channels: [],
          },
        ],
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
      title={<Trans>Create a new category</Trans>}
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
        <DialogField label={<Trans>Name</Trans>}>
          <TextInput
            name="name"
            autofocus
            maxlength={32}
            placeholder={t`Name`}
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
