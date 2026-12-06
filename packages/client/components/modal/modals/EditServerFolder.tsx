import { createSignal } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import { ColourSwatches } from "@revolt/app/interface/settings/server/controls";
import {
  FieldGroup,
  TextInput,
} from "@revolt/app/interface/settings/user/voice/controls";
import { useState } from "@revolt/state";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Modal to rename a server folder or change its colour
 *
 * zz: redesigned input; colour as the 28px swatches of the role editor
 * (six colours, custom, none) instead of the 33-colour palette
 */
export function EditServerFolderModal(
  props: DialogProps & Modals & { type: "edit_server_folder" },
) {
  const state = useState();
  const { showError } = useModals();

  /* eslint-disable solid/reactivity */
  const [name, setName] = createSignal(props.folder.name);
  const [colour, setColour] = createSignal(props.folder.colour ?? null);
  /* eslint-enable solid/reactivity */

  function onSubmit() {
    try {
      state.ordering.editFolder(props.folder.id, {
        name: name(),
        colour: colour() ?? undefined,
      });

      props.onClose();
    } catch (error) {
      showError(error);
    }
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Edit folder</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Save</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
        },
      ]}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogField label={<Trans>Name</Trans>}>
          <TextInput
            name="folder_name"
            autofocus
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </DialogField>
        <FieldGroup label={<Trans>Folder colour</Trans>}>
          <ColourSwatches colour={colour()} onChange={setColour} />
        </FieldGroup>
      </DialogForm>
    </Dialog>
  );
}
