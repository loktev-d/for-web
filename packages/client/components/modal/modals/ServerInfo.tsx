import { Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css, cva } from "styled-system/css";

import { useClient } from "@revolt/client";
import { Markdown } from "@revolt/markdown";
import { Dialog, DialogProps, Symbol } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

/**
 * zz: dialog frame from the Overlays mockup (440px, 20px padding, 17px
 * title); the actions are a menu of 44px rows instead of a button row
 * that couldn't fit four buttons
 */
export function ServerInfoModal(
  props: DialogProps & Modals & { type: "server_info" },
) {
  const { t } = useLingui();
  const client = useClient();
  const { openModal } = useModals();

  const canOpenSettings = () =>
    props.server.orPermission(
      "ManageServer",
      "ManageCustomisation",
      "ManageRole",
      "ManagePermissions",
    );

  /** open another modal in place of this one */
  function replaceWith(modal: Parameters<typeof openModal>[0]) {
    openModal(modal);
    props.onClose();
  }

  return (
    <Dialog show={props.show} onClose={props.onClose} padding={0}>
      <div class={frame}>
        <header class={head}>
          <h2 class={title}>{props.server.name}</h2>
          <button
            type="button"
            class={close}
            aria-label={t`Close`}
            onClick={() => props.onClose()}
          >
            <Symbol size={20}>close</Symbol>
          </button>
        </header>

        <Show when={props.server.description}>
          <div class={description}>
            <Markdown content={props.server.description!} />
          </div>
        </Show>

        <div class={menu}>
          <Show when={canOpenSettings()}>
            <button
              type="button"
              class={row()}
              onClick={() =>
                replaceWith({
                  type: "settings",
                  config: "server",
                  context: props.server,
                })
              }
            >
              <Symbol size={20}>settings</Symbol>
              <Trans>Settings</Trans>
            </button>
          </Show>
          <button
            type="button"
            class={row()}
            onClick={() =>
              replaceWith({
                type: "server_identity",
                member: props.server.member!,
              })
            }
          >
            <Symbol size={20}>badge</Symbol>
            <Trans>Edit Identity</Trans>
          </button>
          <button
            type="button"
            class={row({ danger: true })}
            onClick={() =>
              replaceWith({
                type: "report_content",
                client: client(),
                target: props.server,
              })
            }
          >
            <Symbol size={20}>flag</Symbol>
            <Trans>Report</Trans>
          </button>
        </div>
      </div>
    </Dialog>
  );
}

const frame = css({
  boxSizing: "border-box",
  width: "440px",
  maxWidth: "calc(100vw - 60px)",
  padding: "20px",
  display: "flex",
  flexDirection: "column",
  gap: "14px",
  color: "var(--md-sys-color-on-surface)",
});

const title = css({
  margin: 0,
  fontSize: "17px",
  fontWeight: 600,
  overflowWrap: "anywhere",
});

const description = css({
  maxHeight: "50vh",
  overflowY: "auto",
  fontSize: "13px",
  lineHeight: 1.5,
  color: "var(--md-sys-color-on-surface-variant)",
  overflowWrap: "anywhere",
});

const head = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  marginRight: "-8px",
});

const close = css({
  flexShrink: 0,
  width: "32px",
  height: "32px",
  display: "grid",
  placeItems: "center",
  marginLeft: "auto",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": { background: "var(--md-sys-color-surface-container-highest)" },
});

const menu = css({
  display: "flex",
  flexDirection: "column",
  margin: "0 -8px -8px",
});

const row = cva({
  base: {
    height: "44px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "0 12px",
    border: 0,
    borderRadius: "10px",
    cursor: "pointer",
    textAlign: "left",
    fontFamily: "inherit",
    fontSize: "14px",
    color: "var(--md-sys-color-on-surface)",
    background: "transparent",
    "& > span:first-child": { color: "var(--md-sys-color-on-surface-variant)" },
    "&:hover": { background: "var(--md-sys-color-surface-container-highest)" },
  },
  variants: {
    danger: {
      true: {
        color: "var(--md-sys-color-error)",
        "& > span:first-child": { color: "var(--md-sys-color-error)" },
      },
    },
  },
});
