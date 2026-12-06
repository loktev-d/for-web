import { For, Show, createMemo, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Server } from "@stoat/lib";
import { css } from "styled-system/css";
import { decodeTime } from "ulid";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { useClient } from "@revolt/client";
import { Markdown } from "@revolt/markdown";
import { Avatar, Dialog, DialogProps, Time } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogForm, DialogQuote } from "./_form";
import {
  DialogTarget,
  pickEmpty,
  pickList,
  pickName,
  pickRadio,
  pickRow,
} from "./_target";

/**
 * Modal to add a bot to a server or group
 *
 * zz: redesigned: bot in a quote block, description in a scrollable
 * quote, search input and a radio list of servers / groups (like the
 * CreateGroup friend list)
 */
export function AddBotModal(props: DialogProps & Modals & { type: "add_bot" }) {
  const { t } = useLingui();
  const client = useClient();
  const { showError } = useModals();

  const [filter, setFilter] = createSignal("");
  const [selected, setSelected] = createSignal<string>();
  const [pending, setPending] = createSignal(false);

  const filterLowercase = createMemo(() => filter().toLowerCase());

  const availableGroups = createMemo(() => {
    const instance = client();

    return [
      ...instance.servers
        .filter((server) => server.havePermission("ManageServer"))
        // this won't always work, but we might as well try:
        .filter((server) => !server.getMember(props.invite.id)),
      ...instance.channels
        .filter((channel) => channel.type === "Group")
        .filter((channel) => !channel.recipientIds.has(props.invite.id)),
    ]
      .filter((group) => group.name.toLowerCase().includes(filterLowercase()))
      .toSorted((a, b) => a.name.localeCompare(b.name));
  });

  // zz: the selection must still be in the (filtered) list
  const entry = () => availableGroups().find((item) => item.id === selected());
  const canSubmit = () => !!entry() && !pending();

  async function onSubmit() {
    const item = entry();
    if (!item || pending()) return;
    setPending(true);
    try {
      if (item instanceof Server) {
        await props.invite.addToServer(item);
      } else {
        await props.invite.addToGroup(item);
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
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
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
        <DialogTarget
          src={props.invite.avatar?.originalUrl} // todo: correct URL
          name={props.invite.username}
          sub={
            <Trans>
              Registered since{" "}
              <Time format="calendar" value={decodeTime(props.invite.id)} />
            </Trans>
          }
        />

        <Show when={props.invite.description}>
          <DialogQuote>
            <div class={description}>
              <Markdown content={props.invite.description} />
            </div>
            <span class={providedBy}>
              <Trans>Description provided by {props.invite.username}</Trans>
            </span>
          </DialogQuote>
        </Show>

        <TextInput
          type="search"
          autofocus
          placeholder={t`Search for groups...`}
          value={filter()}
          onInput={(e) => setFilter(e.currentTarget.value)}
        />

        <div class={pickList} role="radiogroup">
          <For
            each={availableGroups()}
            fallback={
              <p class={pickEmpty}>
                <Trans>Nothing found</Trans>
              </p>
            }
          >
            {(item) => {
              const checked = () => selected() === item.id;
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={checked()}
                  class={pickRow}
                  onClick={() => setSelected(item.id)}
                >
                  <Avatar
                    src={item.animatedIconURL}
                    fallback={item.name}
                    size={28}
                    shape={item instanceof Server ? "circle" : "rounded-square"}
                  />
                  <span class={pickName}>{item.name}</span>
                  <span class={pickRadio} data-checked={checked()} />
                </button>
              );
            }}
          </For>
        </div>

        <p class={note}>
          <Trans>Bots are not verified by Stoat.</Trans>{" "}
          <Trans>The bot will not be granted any permissions.</Trans>
        </p>
      </DialogForm>
    </Dialog>
  );
}

const description = css({
  maxHeight: "120px",
  overflowY: "auto",
  lineHeight: 1.5,
  wordBreak: "break-word",
  "& p": { margin: 0 },
});

const providedBy = css({
  display: "block",
  marginTop: "6px",
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
});

const note = css({
  margin: 0,
  fontSize: "12px",
  lineHeight: 1.5,
  color: "var(--md-sys-color-outline)",
});
