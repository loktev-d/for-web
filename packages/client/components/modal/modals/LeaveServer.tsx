import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { useMutation } from "@tanstack/solid-query";
import { css } from "styled-system/css";

import {
  RowText,
  Toggle,
} from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogForm, DialogText } from "./_form";

/**
 * Modal to leave a server
 *
 * zz: confirmation per the Overlays mockup, red "Leave", the silent
 * option as a switch row
 */
export function LeaveServerModal(
  props: DialogProps & Modals & { type: "leave_server" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const [silent, setSilent] = createSignal(false);

  const leaveServer = useMutation(() => ({
    mutationFn: () => props.server.delete(silent()),
    onError: showError,
    onSuccess: () => props.onClose(),
  }));

  function onSubmit() {
    if (leaveServer.isPending) return;
    // errors are shown by onError
    leaveServer.mutateAsync().catch(() => {});
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Leave {props.server.name}?</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Leave</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          danger: true,
        },
      ]}
      isDisabled={leaveServer.isPending}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogText>
          <Trans>You won't be able to rejoin unless you are re-invited.</Trans>
        </DialogText>
        <div class={row}>
          <RowText
            title={<Trans>Don't notify others that you've left</Trans>}
          />
          <Toggle
            checked={silent()}
            onChange={setSilent}
            label={t`Don't notify others that you've left`}
          />
        </div>
      </DialogForm>
    </Dialog>
  );
}

// zz: switch row on a lowest-surface panel, like the mockup's quote block
const row = css({
  display: "flex",
  alignItems: "center",
  gap: "16px",
  padding: "10px 12px",
  borderRadius: "10px",
  background: "var(--md-sys-color-surface-container-lowest)",
  fontSize: "14px",
});
