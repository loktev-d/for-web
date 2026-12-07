import { JSX } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { Dialog, DialogProps, Symbol } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

/**
 * Modal to create a group or server
 *
 * zz: two choice tiles instead of a yes/no style question
 */
export function CreateGroupOrServer(
  props: DialogProps & Modals & { type: "create_group_or_server" },
) {
  const { openModal } = useModals();

  function pick(type: "create_group" | "create_server") {
    openModal({ type, client: props.client });
    props.onClose();
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Create a group or server</Trans>}
      minWidth={440}
      closeButton
    >
      <div class={choiceList}>
        <Choice
          icon="group"
          title={<Trans>Group</Trans>}
          description={
            <Trans>A private chat with a few friends, no channels.</Trans>
          }
          onClick={() => pick("create_group")}
        />
        <Choice
          icon="forum"
          title={<Trans>Server</Trans>}
          description={
            <Trans>Text and voice channels, roles and invites.</Trans>
          }
          onClick={() => pick("create_server")}
        />
      </div>
    </Dialog>
  );
}

/** zz: choice tile, shared with CreateOrJoinServer */
export function Choice(props: {
  icon: string;
  title: JSX.Element;
  description: JSX.Element;
  onClick: () => void;
}) {
  return (
    <button type="button" class={choice} onClick={() => props.onClick()}>
      <span class={iconTile}>
        <Symbol size={22}>{props.icon}</Symbol>
      </span>
      <span class={text}>
        <span class={choiceTitle}>{props.title}</span>
        <span class={choiceDescription}>{props.description}</span>
      </span>
      <Symbol size={20}>chevron_right</Symbol>
    </button>
  );
}

export const choiceList = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
});

const choice = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minHeight: "64px",
  padding: "12px 14px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  borderRadius: "12px",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  color: "var(--md-sys-color-outline)",
  background: "var(--md-sys-color-surface-container)",
  transition: "border-color var(--transitions-fast)",
  "&:hover": { borderColor: "#3a3d44" },
  "&:focus-visible": {
    outline: "2px solid var(--md-sys-color-primary)",
    outlineOffset: "2px",
  },
});

const iconTile = css({
  flexShrink: 0,
  width: "40px",
  height: "40px",
  display: "grid",
  placeItems: "center",
  borderRadius: "10px",
  color: "var(--md-sys-color-primary)",
  background: "#2a2416",
});

const text = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: "2px",
});

const choiceTitle = css({
  fontSize: "15px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface)",
});

const choiceDescription = css({
  fontSize: "13px",
  lineHeight: 1.4,
  color: "var(--md-sys-color-on-surface-variant)",
});
