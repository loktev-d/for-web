import { Show } from "solid-js";

import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { MessageContextMenu, useMessage } from "@revolt/app";
import { useUser } from "@revolt/client";
import { useState } from "@revolt/state";
import { Ripple } from "@revolt/ui/components/design";
import { Symbol } from "@revolt/ui/components/utils";

export function MessageToolbar() {
  const user = useUser();
  const state = useState();
  const { message, reactPicker } = useMessage();

  let reactRef;

  // todo: a11y for buttons; tabindex

  return (
    <Base class="Toolbar">
      {/* zz: Main mockup: react, reply, more (edit / delete live in "more") */}
      <Show when={message?.channel?.havePermission("React")}>
        <div
          ref={reactRef}
          class={tool()}
          onClick={(e) => reactPicker!()?.onClickEmoji(e, reactRef)}
        >
          <Ripple />
          <Symbol size={17}>add_reaction</Symbol>
        </div>
      </Show>
      <Show when={message?.channel?.havePermission("SendMessage")}>
        <div
          class={tool()}
          onClick={() => state.draft.addReply(message!, user()!.id)}
        >
          <Ripple />
          <Symbol size={17}>reply</Symbol>
        </div>
      </Show>
      <div
        class={tool()}
        use:floating={{
          contextMenu: () => (
            <MessageContextMenu message={message!} reactPicker={reactPicker} />
          ),
          contextMenuHandler: "click",
        }}
      >
        <Ripple />
        <Symbol size={17}>more_horiz</Symbol>
      </div>
    </Base>
  );
}

const Base = styled("div", {
  base: {
    // zz: floating pill with soft shadow, like the mockup
    top: "-14px",
    right: "20px",
    position: "absolute",
    zIndex: 2,

    alignItems: "center",
    gap: "2px",
    padding: "3px",

    display: "none",
    overflow: "hidden",
    borderRadius: "10px",
    border: "1px solid var(--md-sys-color-surface-bright)",
    boxShadow: "0 6px 16px rgba(0, 0, 0, 0.35)",

    color: "var(--md-sys-color-on-surface-variant)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
});

const tool = cva({
  base: {
    cursor: "pointer",
    position: "relative",
    width: "32px",
    height: "32px",
    display: "grid",
    placeItems: "center",
    borderRadius: "7px",
    "&:hover": {
      color: "var(--md-sys-color-on-surface)",
      background: "var(--md-sys-color-surface-bright)",
    },
  },
});
