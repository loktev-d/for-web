import { For, Show, createMemo, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { useClient } from "@revolt/client";
import { Avatar, Dialog, DialogProps, Symbol } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogForm } from "./_form";
import { pickBox, pickEmpty, pickList, pickName, pickRow } from "./_target";

/**
 * Add members to an existing group
 *
 * zz: search input and a checkbox list of friends, as in CreateGroup
 */
export function AddMembersToGroupModal(
  props: DialogProps & Modals & { type: "add_members_to_group" },
) {
  const { t } = useLingui();
  const client = useClient();
  const { showError } = useModals();

  const [selected, setSelected] = createSignal<string[]>([]);
  const [filter, setFilter] = createSignal("");
  const [pending, setPending] = createSignal(false);
  const canSubmit = () => selected().length > 0 && !pending();

  const users = createMemo(() => {
    const q = filter().toLowerCase();
    return client()
      .users.filter((user) => user.relationship === "Friend")
      .filter((user) => !props.group.recipientIds.has(user.id))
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
      for (const user of selected()) {
        await props.group.addMember(user);
      }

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
      title={<Trans>Add friends to group</Trans>}
      actions={[
        { text: <Trans>Close</Trans> },
        {
          text: <Trans>Add</Trans>,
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
        <div class={field}>
          <span>
            <Trans>Select members to add</Trans>
            <Show when={selected().length}> · {selected().length}</Show>
          </span>
          <TextInput
            type="search"
            autofocus
            placeholder={t`Search for users...`}
            value={filter()}
            onInput={(e) => setFilter(e.currentTarget.value)}
          />
        </div>

        <div class={pickList} role="group">
          <For
            each={users()}
            fallback={
              <p class={pickEmpty}>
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
                  class={pickRow}
                  onClick={() => toggle(user.id)}
                >
                  <Avatar
                    src={user.animatedAvatarURL}
                    fallback={user.displayName}
                    size={28}
                  />
                  <span class={pickName}>{user.displayName}</span>
                  <span class={pickBox} data-checked={checked()}>
                    <Show when={checked()}>
                      <Symbol size={16}>check</Symbol>
                    </Show>
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </DialogForm>
    </Dialog>
  );
}

const field = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});
