import { Trans } from "@lingui/solid/macro";
import { useMutation } from "@tanstack/solid-query";

import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogText } from "./_form";
import { DialogBody, DialogTarget } from "./_target";

/**
 * Remove a server member's timeout
 *
 * zz: member in a quote block; lifting a timeout is not destructive,
 * so the action stays primary (amber)
 */
export function RemoveTimeoutModal(
  props: DialogProps & Modals & { type: "remove_timeout" },
) {
  const { showError } = useModals();

  const removeTimeout = useMutation(() => ({
    mutationFn: () => props.member.removeTimeout(),
    onError: showError,
  }));

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Remove Timeout</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Remove Timeout</Trans>,
          onClick: removeTimeout.mutateAsync,
        },
      ]}
      isDisabled={removeTimeout.isPending}
    >
      <DialogBody>
        <DialogTarget
          src={props.member.user?.animatedAvatarURL}
          name={props.member.user?.username}
        />
        <DialogText>
          <Trans>
            {props.member.user?.username}'s timeout will be removed and they
            will be able to interact with the server again.
          </Trans>
        </DialogText>
      </DialogBody>
    </Dialog>
  );
}
