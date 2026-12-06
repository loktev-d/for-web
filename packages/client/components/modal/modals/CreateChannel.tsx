import { For, JSX, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import {
  FieldGroup,
  TextInput,
} from "@revolt/app/interface/settings/user/voice/controls";
import { useNavigate } from "@revolt/routing";
import { Dialog, DialogProps, Symbol } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";

type ChannelType = "Text" | "Voice";

/**
 * Modal to create a new server channel
 *
 * zz: redesigned input; the type is two compact choice tiles side by
 * side (icon tile as in CreateGroupOrServer, amber when picked)
 */
export function CreateChannelModal(
  props: DialogProps & Modals & { type: "create_channel" },
) {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { showError } = useModals();

  const [name, setName] = createSignal("");
  const [type, setType] = createSignal<ChannelType>("Text");
  const [pending, setPending] = createSignal(false);
  const canSubmit = () => !!name().trim() && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      const channel = await props.server.createChannel({
        type: type(),
        name: name().trim(),
      });

      //Reorder categories
      const newChId = channel.id,
        catId = props.categoryId;
      if (catId && catId !== "default") {
        let ch, chIds;
        props.server.edit({
          categories: props.server.orderedChannels.map((cat) => {
            chIds = [];
            for (ch of cat.channels) if (ch.id !== newChId) chIds.push(ch.id);
            if (cat.id === catId) chIds.push(newChId);
            return { ...cat, channels: chIds };
          }),
        });
      }

      if (props.cb) {
        props.cb(channel);
      } else {
        navigate(`/server/${props.server.id}/channel/${newChId}`);
      }

      props.onClose();
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  const types: { value: ChannelType; icon: string; title: JSX.Element }[] = [
    { value: "Text", icon: "tag", title: <Trans>Text Channel</Trans> },
    { value: "Voice", icon: "volume_up", title: <Trans>Voice Channel</Trans> },
  ];

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Create channel</Trans>}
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
      <DialogForm onSubmit={onSubmit}>
        <DialogField label={<Trans>Channel Name</Trans>}>
          <TextInput
            name="name"
            autofocus
            maxlength={32}
            placeholder={t`Channel Name`}
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </DialogField>
        <FieldGroup label={<Trans>Channel Type</Trans>}>
          <div role="radiogroup" class={tiles}>
            <For each={types}>
              {(option) => (
                <button
                  type="button"
                  role="radio"
                  class={tile}
                  aria-checked={type() === option.value}
                  onClick={() => setType(option.value)}
                >
                  <span class={iconTile}>
                    <Symbol size={20}>{option.icon}</Symbol>
                  </span>
                  <span class={tileTitle}>{option.title}</span>
                </button>
              )}
            </For>
          </div>
        </FieldGroup>
      </DialogForm>
    </Dialog>
  );
}

const tiles = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "8px",
});

// zz: CreateGroupOrServer tile, compact: 56px, 32px icon tile, no chevron
const tile = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  minWidth: 0,
  height: "56px",
  padding: "0 12px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  borderRadius: "12px",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container)",
  transition: "border-color var(--transitions-fast)",
  "&:hover": { borderColor: "#3a3d44" },
  "&[aria-checked=true]": {
    borderColor: "var(--md-sys-color-primary)",
    background: "#2a2416",
  },
  "&:focus-visible": {
    outline: "2px solid var(--md-sys-color-primary)",
    outlineOffset: "2px",
  },
});

const iconTile = css({
  flexShrink: 0,
  width: "32px",
  height: "32px",
  display: "grid",
  placeItems: "center",
  borderRadius: "8px",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "var(--md-sys-color-surface-container-highest)",
  "[aria-checked=true] > &": {
    color: "var(--md-sys-color-primary)",
    background: "rgba(245, 181, 68, 0.14)",
  },
});

const tileTitle = css({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: "14px",
  fontWeight: 600,
});
