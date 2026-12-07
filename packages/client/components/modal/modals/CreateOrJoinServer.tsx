import { Trans } from "@lingui/solid/macro";

import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { Choice, choiceList } from "./CreateGroupOrServer";

/**
 * Modal to create or join a server
 *
 * zz: two choice tiles and a close X, as the group/server picker
 */
export function CreateOrJoinServerModal(
  props: DialogProps & Modals & { type: "create_or_join_server" },
) {
  const { openModal } = useModals();

  function pick(type: "create_server" | "join_server") {
    openModal({ type, client: props.client });
    props.onClose();
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Create or join a server</Trans>}
      minWidth={440}
      closeButton
    >
      <div class={choiceList}>
        <Choice
          icon="add"
          title={<Trans>Create a server</Trans>}
          description={
            <Trans>Text and voice channels, roles and invites.</Trans>
          }
          onClick={() => pick("create_server")}
        />
        <Choice
          icon="login"
          title={<Trans>Join a server</Trans>}
          description={
            <Trans>Paste an invite link or code from a friend.</Trans>
          }
          onClick={() => pick("join_server")}
        />
      </div>
    </Dialog>
  );
}
