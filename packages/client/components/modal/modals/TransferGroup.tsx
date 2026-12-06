import { Trans } from "@lingui/solid/macro";
import { useMutation } from "@tanstack/solid-query";

import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogText } from "./_form";
import { DialogBody, DialogTarget } from "./_target";

/**
 * Confirmation modal to transfer ownership
 *
 * zz: new owner in a quote block, red Confirm (can't be taken back)
 */
export function TransferOwnershipModal(
  props: DialogProps & Modals & { type: "transfer_ownership" },
) {
  const { showError } = useModals();

  const transferOwnership = useMutation(() => ({
    mutationFn: () => props.channel.edit({ owner: props.user.id }),
    onSuccess: () => props.onClose(),
    onError: showError,
  }));

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Transfer Ownership</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Confirm</Trans>,
          onClick: () => transferOwnership.mutateAsync(),
          isDisabled: transferOwnership.isPending,
          danger: true,
        },
      ]}
    >
      <DialogBody>
        <DialogTarget src={props.user?.avatarURL} name={props.user?.username} />
        <DialogText>
          <Trans>
            Are you sure you want to transfer ownership to{" "}
            <strong>{props.user?.username}</strong>?
          </Trans>
        </DialogText>
      </DialogBody>
    </Dialog>
  );
}
