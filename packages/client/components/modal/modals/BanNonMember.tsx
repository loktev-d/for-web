import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm, DialogText } from "./_form";
import { DialogTarget } from "./_target";

/**
 * Ban a server non-member with reason
 *
 * zz: redesigned like BanMember (no message history option)
 */
export function BanNonMemberModal(
  props: DialogProps & Modals & { type: "ban_non_member" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const [reason, setReason] = createSignal("");
  const [pending, setPending] = createSignal(false);

  async function onSubmit() {
    if (pending()) return;
    setPending(true);
    try {
      await props.server.banUser(props.user.id, {
        reason: reason(),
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
      title={<Trans>Ban User</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Ban</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          isDisabled: pending(),
          danger: true,
        },
      ]}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogTarget
          src={props.user?.animatedAvatarURL}
          name={props.user?.username}
        />
        <DialogText>
          <Trans>You are about to ban {props.user?.username}</Trans>
          <br />
          <Trans>
            This user is not part of the server and may already be banned
          </Trans>
        </DialogText>
        <DialogField label={<Trans>Reason</Trans>}>
          <TextInput
            name="reason"
            autofocus
            maxlength={1024}
            placeholder={t`User broke a certain rule…`}
            value={reason()}
            onInput={(e) => setReason(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
