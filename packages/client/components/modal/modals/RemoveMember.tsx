import { Trans } from "@lingui/solid/macro";
import { useMutation } from "@tanstack/solid-query";

import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogText } from "./_form";
import { DialogBody, DialogTarget } from "./_target";

/**
 * Remove a member from a group
 *
 * zz: user in a quote block, red Remove
 */
export function RemoveMemberModal(
  props: DialogProps & Modals & { type: "remove_member" },
) {
  const { showError } = useModals();

  const removeMember = useMutation(() => ({
    mutationFn: (user: string) => {
      return props.group.removeMember(user);
    },
    onError: showError,
  }));

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Remove Member</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Remove</Trans>,
          onClick: () => removeMember.mutateAsync(props.user.id),
          danger: true,
        },
      ]}
      isDisabled={removeMember.isPending}
    >
      <DialogBody>
        <DialogTarget
          src={props.user.animatedAvatarURL}
          name={props.user.displayName ?? props.user.username}
        />
        <DialogText>
          <Trans>
            Are you sure you want to remove{" "}
            {props.user?.displayName ?? props.user.username} from{" "}
            {props.group.name}?
          </Trans>
        </DialogText>
      </DialogBody>
    </Dialog>
  );
}
