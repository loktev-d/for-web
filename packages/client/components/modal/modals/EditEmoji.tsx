import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

/**
 * Rename a custom emoji
 *
 * zz: redesigned input with the emoji shown beside it
 */
export function EditEmojiModal(
  props: DialogProps & Modals & { type: "edit_emoji" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  // eslint-disable-next-line solid/reactivity
  const [name, setName] = createSignal(props.emoji.name);
  const [pending, setPending] = createSignal(false);
  const canSubmit = () => !!name() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      await props.emoji.edit({
        name: name(),
      });
      props.onClose();
    } catch (err) {
      showError(err);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Rename emoji</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Change</Trans>,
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
        <DialogField label={<Trans>Emoji Name</Trans>}>
          <div class={row}>
            <span class={preview}>
              <img src={props.emoji.url} alt={`:${props.emoji.name}:`} />
            </span>
            <TextInput
              name="emojiName"
              autofocus
              maxlength={32}
              placeholder={t`Emoji Name`}
              value={name()}
              onInput={(e) => setName(e.currentTarget.value)}
            />
          </div>
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
});

// zz: 40px tile, the height of the input next to it
const preview = css({
  flexShrink: 0,
  width: "40px",
  height: "40px",
  display: "grid",
  placeItems: "center",
  borderRadius: "8px",
  background: "var(--md-sys-color-surface-container-highest)",
  "& img": {
    width: "28px",
    height: "28px",
    objectFit: "contain",
  },
  _phone: { width: "44px", height: "44px", borderRadius: "10px" },
});
