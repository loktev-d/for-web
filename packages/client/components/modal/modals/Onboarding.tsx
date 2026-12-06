import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm, DialogText } from "./_form";

const MAX_LENGTH = 32;

/**
 * Modal to pick a new username
 *
 * zz: redesigned input, with the same explanation as the login flow
 */
export function OnboardingModal(
  props: DialogProps & Modals & { type: "onboarding" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const [username, setUsername] = createSignal("");
  const [pending, setPending] = createSignal(false);

  const canSubmit = () => !!username() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      await props.callback(username());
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
      title={<Trans>Choose username</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          // zz: "Continue" instead of "Good" on the primary button
          text: <Trans>Continue</Trans>,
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
          <Trans>
            Pick a username that you want people to be able to find you by. This
            can be changed later in your user settings.
          </Trans>
        </DialogText>
        <DialogField
          label={<Trans>Username</Trans>}
          hint={`${username().length}/${MAX_LENGTH}`}
        >
          <TextInput
            name="username"
            autofocus
            autocomplete="username"
            required
            minlength={1}
            maxlength={MAX_LENGTH}
            placeholder={t`Username`}
            value={username()}
            onInput={(e) => setUsername(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
