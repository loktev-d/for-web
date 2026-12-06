import { createSignal } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Modal to rename a category
 *
 * zz: redesigned input
 */
export function EditCategoryModal(
  props: DialogProps & Modals & { type: "edit_category" },
) {
  const { showError } = useModals();

  // eslint-disable-next-line solid/reactivity
  const [name, setName] = createSignal(props.category.title);
  const [pending, setPending] = createSignal(false);

  async function onSubmit() {
    if (pending()) return;
    setPending(true);
    try {
      const text = name();
      await props.server.edit({
        categories: [...props.server.categories!].map((c) => {
          return {
            ...c,
            title: c.id === props.category.id ? text : c.title,
          };
        }),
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
      title={<Trans>Rename category</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Rename</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
        },
      ]}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogField label={<Trans>New name</Trans>}>
          <TextInput
            name="category_name"
            autofocus
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
