import { For, Show, createMemo, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { useClient } from "@revolt/client";
import { Avatar, Dialog, DialogProps, Symbol } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

/**
 * Create a new group and optionally add members
 *
 * zz: redesigned inputs and a checkbox list of friends
 */
export function CreateGroupModal(
  props: DialogProps & Modals & { type: "create_group" },
) {
  const { t } = useLingui();
  const client = useClient();
  const { showError } = useModals();

  const [name, setName] = createSignal("");
  const [selected, setSelected] = createSignal<string[]>([]);
  const [filter, setFilter] = createSignal("");
  const [pending, setPending] = createSignal(false);
  const canSubmit = () => !!name().trim() && !pending();

  const friends = createMemo(() => {
    const q = filter().toLowerCase();
    return client()
      .users.filter((user) => user.relationship === "Friend")
      .filter((user) => user.displayName.toLowerCase().includes(q))
      .toSorted((a, b) => a.displayName.localeCompare(b.displayName));
  });

  function toggle(id: string) {
    setSelected((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      await props.client.channels.createGroup(name().trim(), selected());
      props.onClose();
    } catch (err) {
      showError(err);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      minWidth={440}
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Create a new group</Trans>}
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
            <Trans>Group Name</Trans>
          </span>
          <TextInput
            name="name"
            autofocus
            maxlength={32}
            placeholder={t`Group Name`}
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </label>

        <div class={field}>
          <span>
            <Trans>Select members to add</Trans>
            <Show when={selected().length}> · {selected().length}</Show>
          </span>
          <TextInput
            type="search"
            placeholder={t`Search for users...`}
            value={filter()}
            onInput={(e) => setFilter(e.currentTarget.value)}
          />
        </div>

        <div class={list} role="group">
          <For
            each={friends()}
            fallback={
              <p class={empty}>
                <Trans>Nothing found</Trans>
              </p>
            }
          >
            {(user) => {
              const checked = () => selected().includes(user.id);
              return (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked()}
                  class={row}
                  onClick={() => toggle(user.id)}
                >
                  <Avatar
                    src={user.animatedAvatarURL}
                    fallback={user.displayName}
                    size={28}
                  />
                  <span class={rowName}>{user.displayName}</span>
                  <span class={box} data-checked={checked()}>
                    <Show when={checked()}>
                      <Symbol size={16}>check</Symbol>
                    </Show>
                  </span>
                </button>
              );
            }}
          </For>
        </div>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

const form = css({
  display: "flex",
  flexDirection: "column",
  gap: "14px",
});

const field = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const list = css({
  display: "flex",
  flexDirection: "column",
  maxHeight: "264px",
  overflowY: "auto",
  margin: "-6px -8px 0",
});

const row = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minHeight: "44px",
  padding: "0 8px",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: "14px",
  color: "var(--md-sys-color-on-surface)",
  background: "transparent",
  "&:hover": { background: "var(--md-sys-color-surface-container-highest)" },
  _phone: { minHeight: "52px" },
});

const rowName = css({
  flexGrow: 1,
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const box = css({
  flexShrink: 0,
  width: "20px",
  height: "20px",
  display: "grid",
  placeItems: "center",
  borderRadius: "6px",
  border: "1.5px solid var(--md-sys-color-outline)",
  color: "var(--md-sys-color-on-primary)",
  "&[data-checked=true]": {
    borderColor: "var(--md-sys-color-primary)",
    background: "var(--md-sys-color-primary)",
  },
});

const empty = css({
  margin: 0,
  padding: "12px 8px",
  fontSize: "13px",
  color: "var(--md-sys-color-outline)",
});
