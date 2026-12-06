import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { useNavigate } from "@revolt/routing";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm, DialogText } from "./_form";

const RE_INVITE_URL = /(?:invite|stt.gg)\/([a-z0-9]+)/gi;

/**
 * Modal to join a server
 *
 * zz: redesigned input
 */
export function JoinServerModal(
  props: DialogProps & Modals & { type: "join_server" },
) {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { showError } = useModals();

  const [link, setLink] = createSignal("");
  const [pending, setPending] = createSignal(false);
  const canSubmit = () => !!link().trim() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      let code = link().trim();
      // zz: the regex is global, reset it so a second attempt matches too
      RE_INVITE_URL.lastIndex = 0;
      const match = RE_INVITE_URL.exec(code);
      if (match) code = match[1];

      // fetch invite and display
      // const invite = await props.client.api.get(`/invites/${code}`);

      // TODO: replace
      const acceptedInvite = await props.client.api.post(`/invites/${code}`);
      if (acceptedInvite.type === "Server") {
        navigate(`/server/${acceptedInvite.server._id}`);
      } else {
        // TODO: group
        // navigate(`/channel/${result.channels}`);
      }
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
      title={<Trans>Join a server</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Join</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          isDisabled: !canSubmit(),
        },
      ]}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogText>
          <Trans>Use a code or invite link</Trans>
        </DialogText>
        <DialogField>
          <TextInput
            name="link"
            autofocus
            aria-label={t`Code`}
            placeholder="stt.gg/wVEJDGVs"
            value={link()}
            onInput={(e) => setLink(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
