import { Show, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

/**
 * Add a new friend by username and discriminator
 *
 * zz: one row (name # tag) in the redesigned input style; pasting
 * "name#1234" into either field fills both
 */
export function AddFriendModal(
  props: DialogProps & Modals & { type: "add_friend" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const [username, setUsername] = createSignal("");
  const [tag, setTag] = createSignal("");
  const [pending, setPending] = createSignal(false);

  const tagValid = () => /^\d{4}$/.test(tag());
  const canSubmit = () => !!username().trim() && tagValid() && !pending();
  const tagError = () => tag().length > 0 && !/^\d{0,4}$/.test(tag());

  function onPaste(e: ClipboardEvent) {
    const match = e.clipboardData
      ?.getData("text")
      .trim()
      .match(/^(.{1,32})#(\d{4})$/);

    if (!match) return;
    e.preventDefault();
    setUsername(match[1]);
    setTag(match[2]);
  }

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      await props.client.api.post(`/users/friend`, {
        username: `${username().trim()}#${tag()}`,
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
      title={<Trans>Add a friend</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Send Request</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          isDisabled: !canSubmit(),
        },
      ]}
      isDisabled={pending()}
    >
      <form
        class={form}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <p class={hint}>
          <Trans>
            Enter their username and tag, or paste them as name#1234.
          </Trans>
        </p>
        <div class={row}>
          <TextInput
            name="username"
            autofocus
            placeholder={t`username`}
            aria-label={t`Username`}
            maxlength={32}
            value={username()}
            onInput={(e) => setUsername(e.currentTarget.value)}
            onPaste={onPaste}
          />
          <span class={hash} aria-hidden="true">
            #
          </span>
          <TextInput
            class={tagInput}
            name="discriminator"
            placeholder="1234"
            aria-label={t`Tag`}
            inputmode="numeric"
            maxlength={4}
            value={tag()}
            onInput={(e) => setTag(e.currentTarget.value)}
            onPaste={onPaste}
          />
        </div>
        <Show when={tagError()}>
          <p class={error}>
            <Trans>The tag must be exactly 4 digits.</Trans>
          </p>
        </Show>
        {/* submit on Enter */}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

const form = css({
  display: "flex",
  flexDirection: "column",
  gap: "10px",
});

const hint = css({
  margin: 0,
  fontSize: "13px",
  lineHeight: 1.5,
  color: "var(--md-sys-color-on-surface-variant)",
});

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
});

const hash = css({
  flexShrink: 0,
  fontSize: "16px",
  color: "var(--md-sys-color-outline)",
});

const tagInput = css({
  flexShrink: 0,
  width: "88px !important",
  fontVariantNumeric: "tabular-nums",
});

const error = css({
  margin: 0,
  fontSize: "12px",
  color: "var(--md-sys-color-error)",
});
