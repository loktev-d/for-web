import { Trans } from "@lingui/solid/macro";
import { useMutation } from "@tanstack/solid-query";

import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogText } from "./_form";
import { DialogBody, MessageQuote } from "./_target";

/**
 * Modal to delete a message
 *
 * zz: Overlays mockup "Удалить сообщение?": message in a quote block,
 * one line of text, red Delete
 */
export function DeleteMessageModal(
  props: DialogProps & Modals & { type: "delete_message" },
) {
  const { showError } = useModals();

  const deleteMessage = useMutation(() => ({
    mutationFn: () => props.message.delete(),
    onError: showError,
  }));

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Delete message</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Delete</Trans>,
          onClick: () => deleteMessage.mutateAsync(),
          danger: true,
        },
      ]}
      isDisabled={deleteMessage.isPending}
    >
      <DialogBody>
        <MessageQuote message={props.message} />
        <DialogText>
          <Trans>Once it's deleted, there's no going back.</Trans>
        </DialogText>
      </DialogBody>
    </Dialog>
  );
}
