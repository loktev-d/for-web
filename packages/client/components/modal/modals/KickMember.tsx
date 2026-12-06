import { Trans } from "@lingui/solid/macro";
import { useMutation } from "@tanstack/solid-query";

import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogText } from "./_form";
import { DialogBody, DialogTarget } from "./_target";

/**
 * Kick a server member
 *
 * zz: member in a quote block, red Kick
 */
export function KickMemberModal(
  props: DialogProps & Modals & { type: "kick_member" },
) {
  const { showError } = useModals();

  const kick = useMutation(() => ({
    mutationFn: () => props.member.kick(),
    onError: showError,
  }));

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Kick Member</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Kick</Trans>,
          onClick: kick.mutateAsync,
          danger: true,
        },
      ]}
      isDisabled={kick.isPending}
    >
      <DialogBody>
        <DialogTarget
          src={props.member.user?.animatedAvatarURL}
          name={props.member.user?.username}
        />
        <DialogText>
          <Trans>You are about to kick {props.member.user?.username}</Trans>
        </DialogText>
      </DialogBody>
    </Dialog>
  );
}
