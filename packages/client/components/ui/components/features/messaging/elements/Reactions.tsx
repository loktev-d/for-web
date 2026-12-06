import { For, Show, createMemo } from "solid-js";

import { useLingui } from "@lingui/solid/macro";
import { API } from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useMessage } from "@revolt/app";
import { Emoji } from "@revolt/markdown";
import { useUsers } from "@revolt/markdown/users";
import { Ripple, Text } from "@revolt/ui/components/design";
import { Tooltip } from "@revolt/ui/components/floating";
import { Row } from "@revolt/ui/components/layout";

import { Symbol } from "@revolt/ui/components";

interface Props {
  /**
   * Reactions data
   */
  reactions?: Map<string, Set<string>>;

  /**
   * Interactions
   */
  interactions: API.Message["interactions"];

  /**
   * ID of current user
   */
  userId?: string;

  /**
   * Add a reaction
   * @param reaction ID
   */
  addReaction(reaction: string): void;

  /**
   * Remove a reaction
   * @param reaction ID
   */
  removeReaction(reaction: string): void;
}

/**
 * Message reactions
 */
export function Reactions(props: Props) {
  const { reactPicker } = useMessage();

  /**
   * Determine two lists of 'required' and 'optional' reactions
   */
  const lists = createMemo(() => {
    const required = new Set<string>();
    const optional = new Set<string>();

    if (props.interactions?.reactions) {
      for (const reaction of props.interactions.reactions) {
        required.add(reaction);
      }
    }

    if (props.reactions) {
      for (const key of props.reactions.keys()) {
        if (!required.has(key)) {
          optional.add(key);
        }
      }
    }

    return {
      required: Array.from(required),
      optional: Array.from(optional),
    };
  });

  /**
   * Determine whether we are showing any reactions
   * @param both Whether to check if both are present
   * @returns Number of either required or optional if present
   */
  const hasReactions = (both?: boolean) => {
    const { required, optional } = lists();
    return both
      ? required.length && optional.length
      : required.length || optional.length;
  };

  let reactRef;

  return (
    <Show when={hasReactions()}>
      <List>
        <For each={lists().required}>
          {(entry) => (
            <Reaction
              reaction={entry}
              active={props.reactions?.get(entry)?.has(props.userId!)}
              users={props.reactions?.get(entry)}
              addReaction={props.addReaction}
              removeReaction={props.removeReaction}
            />
          )}
        </For>
        <Show when={hasReactions(true)}>
          <Divider />
        </Show>
        <For each={lists().optional}>
          {(entry) => (
            <Reaction
              reaction={entry}
              active={props.reactions?.get(entry)?.has(props.userId!)}
              users={props.reactions?.get(entry)}
              addReaction={props.addReaction}
              removeReaction={props.removeReaction}
            />
          )}
        </For>
        <div
          ref={reactRef}
          onClick={(e) => reactPicker!()?.onClickEmoji(e, reactRef)}
        >
          <AddReaction class="add">
            <Ripple />
            <Symbol size={16}>add_reaction</Symbol>
          </AddReaction>
        </div>
      </List>
    </Show>
  );
}

/**
 * Render the reaction
 */
function Reaction(props: {
  reaction: string;
  active?: boolean;
  users?: Set<string>;
  addReaction(id: string): void;
  removeReaction(id: string): void;
}) {
  const { t } = useLingui();
  const users = useUsers(() => [...(props.users?.values() ?? [])], false, true);

  /**
   * Handle toggling reaction
   */
  function onClick() {
    if (props.active) {
      props.removeReaction(props.reaction);
    } else {
      props.addReaction(props.reaction);
    }
  }

  /**
   * Generate list of users
   */
  const peopleList = () => {
    const all = users();
    const list = all.filter((user) => user);
    const unknown =
      all.filter((user) => !user).length + Math.max(0, list.length - 3);

    const usernames = list
      .slice(0, 2)
      .map((user) => user?.username)
      .join(", ");

    if (unknown) {
      if (usernames) {
        return t`${usernames} and ${unknown} others reacted`;
      } else if (unknown === 1) {
        return t`1 person reacted`;
      } else {
        return t`${unknown} reacted`;
      }
    } else {
      return t`${usernames} reacted`;
    }
  };

  return (
    <Tooltip
      placement="top"
      longPress
      content={() => (
        <Row align gap="lg">
          <span style={{ "--emoji-size": "3em" }}>
            <Emoji emoji={props.reaction} />
          </span>
          <Text class="_messages">
            <PeopleList>{peopleList()}</PeopleList>
          </Text>
        </Row>
      )}
      aria={peopleList()}
    >
      <ReactionBase
        active={props.active}
        class={phoneReaction}
        onClick={onClick}
      >
        <Ripple />
        <Emoji emoji={props.reaction} /> {props.users?.size || 0}
      </ReactionBase>
    </Tooltip>
  );
}

/**
 * Reaction styling
 */
const ReactionBase = styled("div", {
  base: {
    // for <Ripple />
    position: "relative",

    display: "flex",
    overflow: "hidden",
    flexDirection: "row",
    // zz: compact pills, own reaction tinted amber
    alignItems: "center",
    gap: "6px",
    cursor: "pointer",
    userSelect: "none",
    verticalAlign: "middle",
    height: "26px",
    paddingInline: "8px",
    borderRadius: "13px",
    border: "1px solid var(--md-sys-color-outline-variant)",
    fontSize: "13px",

    transition: "var(--transitions-fast) all",
    fontWeight: 500,
    fontFeatureSettings: "'tnum' 1",

    "& img": {
      width: "16px",
      height: "16px",
      objectFit: "contain",
    },
  },
  variants: {
    active: {
      true: {
        color: "var(--md-sys-color-on-primary-container)",
        // Main mockup: border #5a4520, fill #2a2214
        borderColor:
          "color-mix(in srgb, var(--md-sys-color-primary) 30%, var(--md-sys-color-surface-container-high))",
        background:
          "color-mix(in srgb, var(--md-sys-color-primary) 8%, var(--md-sys-color-surface-container-high))",
      },
      false: {
        color: "var(--md-sys-color-on-surface-variant)",
        background: "var(--md-sys-color-surface-container)",
        "&:hover": {
          borderColor: "var(--md-sys-color-outline)",
        },
      },
    },
  },
  defaultVariants: {
    active: false,
  },
});

/**
 * zz: MobileChat mockup: bigger pills for fingers, 30px, 0 10px, 14px
 */
const phoneReaction = css({
  _phone: {
    height: "30px",
    paddingInline: "10px",
    borderRadius: "15px",
    fontSize: "14px",
  },
});

/**
 * Add reaction button styling
 */
const AddReaction = styled(ReactionBase, {
  base: {
    // for <Ripple />
    position: "relative",

    opacity: 0,
    justifyContent: "center",
    color: "var(--md-sys-color-outline)",
    background: "transparent",
    width: "30px",
    paddingInline: 0,
  },
});

/**
 * List divider
 */
const Divider = styled("div", {
  base: {
    width: "1px",
    height: "14px",
    background: "var(--md-sys-color-outline-variant)",
  },
});

/**
 * Base component for the reactions list
 */
const List = styled("div", {
  base: {
    width: "100%",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    // mockup: gap 6px, 2px under the text
    gap: "6px",
    marginTop: "2px",
    "&:hover .add": {
      opacity: 1,
    },
    // MobileChat mockup: 7px under the text with the list's 6px gap
    _phone: { marginTop: "1px" },
  },
});

/**
 * List of people who have reacted
 */
const PeopleList = styled("span", {
  base: {
    lineClamp: 2,
    // display: "-webkit-box",
    // WebkitLineClamp: 2,
    // WebkitBoxOrient: "vertical",
    maxWidth: "200px",
    overflow: "hidden",
    whiteSpace: "pre-wrap",
    textOverflow: "ellipsis",
  },
});
