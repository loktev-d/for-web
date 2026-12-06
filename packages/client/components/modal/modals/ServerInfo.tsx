import { Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { css, cva } from "styled-system/css";

import { useClient } from "@revolt/client";
import { Markdown } from "@revolt/markdown";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

/**
 * zz: laid out like the confirmation dialog in the Overlays mockup:
 * 440px, 20px padding, 17px title, 38px buttons in a right-aligned row
 * that wraps instead of running off the left edge
 */
export function ServerInfoModal(
  props: DialogProps & Modals & { type: "server_info" },
) {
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
        <h2 class={title}>{props.server.name}</h2>

        <Show when={props.server.description}>
          <div class={description}>
            <Markdown content={props.server.description!} />
          </div>
        </Show>

        <div class={actions}>
          <button
            type="button"
            class={button()}
            onClick={() =>
              replaceWith({
                type: "report_content",
                client: client(),
                target: props.server,
              })
            }
          >
            <Trans>Report</Trans>
          </button>
          <button
            type="button"
            class={button()}
            onClick={() =>
              replaceWith({
                type: "server_identity",
                member: props.server.member!,
              })
            }
          >
            <Trans>Edit Identity</Trans>
          </button>
          <Show when={canOpenSettings()}>
            <button
              type="button"
              class={button()}
              onClick={() =>
                replaceWith({
                  type: "settings",
                  config: "server",
                  context: props.server,
                })
              }
            >
              <Trans>Settings</Trans>
            </button>
          </Show>
          <button
            type="button"
            class={button({ primary: true })}
            onClick={() => props.onClose()}
          >
            <Trans>Close</Trans>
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

const actions = css({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "flex-end",
  gap: "8px",
});

const button = cva({
  base: {
    height: "38px",
    padding: "0 16px",
    border: 0,
    borderRadius: "8px",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: "14px",
    whiteSpace: "nowrap",
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
    "&:hover": { background: "var(--md-sys-color-surface-bright)" },
  },
  variants: {
    primary: {
      true: {
        fontWeight: 600,
        color: "var(--md-sys-color-on-primary)",
        background: "var(--md-sys-color-primary)",
        "&:hover": { background: "var(--md-sys-color-primary-fixed)" },
      },
    },
  },
});
