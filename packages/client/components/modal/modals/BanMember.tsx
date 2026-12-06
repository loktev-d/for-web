import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import {
  SelectField,
  TextInput,
} from "@revolt/app/interface/settings/user/voice/controls";
import { useDurationFormat } from "@revolt/i18n/durations";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm, DialogText } from "./_form";
import { DialogTarget } from "./_target";

/**
 * Ban a server member with reason
 *
 * zz: redesigned: member in a quote block, reason input, native select
 * for the message history to delete; red Ban button
 */
export function BanMemberModal(
  props: DialogProps & Modals & { type: "ban_member" },
) {
  const { t } = useLingui();
  const { showError } = useModals();
  const duration = useDurationFormat();

  const [reason, setReason] = createSignal("");
  const [deleteSeconds, setDeleteSeconds] = createSignal("0");
  const [pending, setPending] = createSignal(false);

  async function onSubmit() {
    if (pending()) return;
    setPending(true);
    try {
      await props.member.ban({
        reason: reason(),
        delete_message_seconds: Number(deleteSeconds()),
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
      title={<Trans>Ban Member</Trans>}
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
          src={props.member.user?.animatedAvatarURL}
          name={props.member.user?.username}
        />
        <DialogText>
          <Trans>You are about to ban {props.member.user?.username}</Trans>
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
        <DialogField label={<Trans>Delete Message History</Trans>}>
          <SelectField
            value={deleteSeconds()}
            onChange={setDeleteSeconds}
            options={[
              { value: "0", title: t`Don't delete messages` },
              { value: "3600", title: duration({ hours: 1 }) },
              { value: "21600", title: duration({ hours: 6 }) },
              { value: "86400", title: duration({ days: 1 }) },
              { value: "259200", title: duration({ days: 3 }) },
              { value: "604800", title: duration({ days: 7 }) },
            ]}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
