import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { useNavigate } from "@revolt/routing";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

/**
 * Modal to create a new server
 *
 * zz: redesigned input; the stoat.chat community guidelines line is
 * dropped, this is our own instance
 */
export function CreateServerModal(
  props: DialogProps & Modals & { type: "create_server" },
) {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { showError } = useModals();

  const [name, setName] = createSignal("");
  const [pending, setPending] = createSignal(false);
  const canSubmit = () => !!name().trim() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      const server = await props.client.servers.createServer({
        name: name().trim(),
      });

      setTimeout(() => navigate(`/server/${server.id}`));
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
      title={<Trans>Create server</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Create</Trans>,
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
        <label class={field}>
          <span>
            <Trans>Server Name</Trans>
          </span>
          <TextInput
            name="name"
            autofocus
            maxlength={32}
            placeholder={t`Server Name`}
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </label>
        <p class={hint}>
          <Trans>You can change the name, icon and banner later.</Trans>
        </p>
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

const field = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const hint = css({
  margin: 0,
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
});
