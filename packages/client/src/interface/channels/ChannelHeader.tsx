import {
  Accessor,
  createMemo,
  Match,
  onCleanup,
  Setter,
  Show,
  Switch,
} from "solid-js";

import { Plural, Trans, useLingui } from "@lingui/solid/macro";
import { Channel } from "@stoat/lib";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { getChannelIcon, useDevice } from "@revolt/common";
import { TextWithEmoji } from "@revolt/markdown";
import { useModals } from "@revolt/modal";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { LAYOUT_SECTIONS } from "@revolt/state/stores/Layout";
import {
  Button,
  IconButton,
  NonBreakingText,
  OverflowingText,
  Spacer,
  Symbol,
  UserStatus,
} from "@revolt/ui";
import {
  ActivityLine,
  userActivity,
} from "@revolt/ui/components/features/profiles/Activity";

import { HeaderIcon } from "../common/CommonHeader";

import { canIHasSidebar, SidebarState } from "./text/TextChannel";

interface Props {
  /**
   * Channel to render header for
   */
  channel: Channel;

  /**
   * Sidebar state
   */
  sidebarState?: Accessor<SidebarState>;

  /**
   * Set sidebar state
   */
  setSidebarState?: Setter<SidebarState>;

  /**
   * zz: chat column toggle while the call is in theater mode
   */
  callChat?: { shown: Accessor<boolean>; toggle: () => void };
}

/**
 * Common channel header component
 */
export function ChannelHeader(props: Props) {
  const { openModal } = useModals();
  const client = useClient();
  const { t } = useLingui();
  const state = useState();
  const voice = useVoice();
  const { layout } = useDevice();

  // zz: Ctrl / Cmd + F focuses the channel search (hint shown in the field)
  let searchInput: HTMLInputElement | undefined;
  const onKey = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === "KeyF") {
      // the field unmounts on narrow windows, keep the browser's find then
      if (!searchInput?.isConnected) return;
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  };
  document.addEventListener("keydown", onKey);
  onCleanup(() => document.removeEventListener("keydown", onKey));

  const searchValue = () => {
    if (!props.sidebarState) return null;

    const state = props.sidebarState();
    if (state.state === "search") return state.query;
    return "";
  };

  return (
    <Show
      when={layout() === "phone"}
      fallback={
        <>
          <Switch>
            <Match
              when={
                props.channel.type === "TextChannel" ||
                props.channel.type === "Group"
              }
            >
              <HeaderIcon>
                {/* zz: Main mockup: a grey 20px "#" */}
                <Show
                  when={props.channel.type === "TextChannel"}
                  fallback={
                    <Symbol size={20} color="var(--md-sys-color-outline)">
                      {getChannelIcon(props.channel)}
                    </Symbol>
                  }
                >
                  <span class={glyph}>#</span>
                </Show>
              </HeaderIcon>
              <NonBreakingText
                class={channelName + " " + mobileOverflow}
                onClick={() =>
                  openModal({
                    type: "channel_info",
                    channel: props.channel,
                  })
                }
              >
                <TextWithEmoji content={props.channel.name!} />
              </NonBreakingText>
              <Show when={layout() !== "phone" && props.channel.description}>
                <Divider />
                <a
                  class={descriptionLink}
                  onClick={() =>
                    openModal({
                      type: "channel_info",
                      channel: props.channel,
                    })
                  }
                  use:floating={{
                    tooltip: {
                      placement: "bottom",
                      content: t`Click to show full description`,
                    },
                  }}
                >
                  <OverflowingText class={topic}>
                    <TextWithEmoji
                      content={props.channel.description?.split("\n").shift()}
                    />
                  </OverflowingText>
                </a>
              </Show>
            </Match>
            <Match when={props.channel.type === "DirectMessage"}>
              <HeaderIcon>
                <span class={glyph}>@</span>
              </HeaderIcon>
              <OverflowingText class={channelName}>
                <TextWithEmoji content={props.channel.recipient?.username} />
              </OverflowingText>
              <UserStatus
                status={props.channel.recipient?.presence}
                size="8px"
              />
            </Match>
            <Match when={props.channel.type === "SavedMessages"}>
              <HeaderIcon>
                <Symbol>note_stack</Symbol>
              </HeaderIcon>
              <Trans>Saved Notes</Trans>
            </Match>
          </Switch>

          <Spacer />
          {/* zz: Main mockup: search, then 36px buttons 4px apart */}
          <div class={tools}>
            <Show when={searchValue() !== null}>
              <Show
                when={
                  layout() === "desktop" ||
                  props.sidebarState!().state !== "default"
                }
                fallback={
                  <IconButton
                    onPress={() =>
                      props.setSidebarState!({ state: "search", query: "" })
                    }
                    use:floating={{
                      tooltip: {
                        placement: "bottom",
                        content: t`Search`,
                      },
                    }}
                  >
                    <Symbol>search</Symbol>
                  </IconButton>
                }
              >
                <label class={searchField}>
                  <Symbol size={16}>search</Symbol>
                  <SearchBox
                    ref={searchInput}
                    placeholder={t`Search`}
                    value={searchValue()!}
                    onChange={(e) =>
                      e.currentTarget.value
                        ? props.setSidebarState!({
                            state: "search",
                            query: e.currentTarget.value,
                          })
                        : props.setSidebarState!({
                            state: "default",
                          })
                    }
                  />
                  <kbd class={kbd}>Ctrl F</kbd>
                </label>
              </Show>
            </Show>

            <Show when={props.callChat}>
              <IconButton
                variant={props.callChat!.shown() ? "filled" : "standard"}
                selected={false}
                onPress={() => props.callChat!.toggle()}
                use:floating={{
                  tooltip: {
                    placement: "bottom",
                    content: props.callChat!.shown()
                      ? t`Hide chat`
                      : t`Show chat`,
                  },
                }}
              >
                <Symbol>chat</Symbol>
              </IconButton>
            </Show>

            <Show
              when={props.channel.isVoice && !voice.showCard(props.channel)}
            >
              <IconButton
                onPress={() => voice.connect(props.channel)}
                use:floating={{
                  tooltip: {
                    placement: "bottom",
                    content: t`Join the voice channel`,
                  },
                }}
              >
                <Symbol>call</Symbol>
              </IconButton>
            </Show>

            <Show when={props.channel.type === "Group"}>
              <Button
                variant="text"
                size="icon"
                onPress={() =>
                  openModal({
                    type: "add_members_to_group",
                    group: props.channel,
                    client: client(),
                  })
                }
                use:floating={{
                  tooltip: {
                    placement: "bottom",
                    content: t`Add friends to group`,
                  },
                }}
              >
                <Symbol>person_add</Symbol>
              </Button>
            </Show>

            <Show when={props.sidebarState}>
              <button
                type="button"
                class={toolButton}
                aria-label={t`View pinned messages`}
                aria-pressed={props.sidebarState!().state === "pins"}
                use:floating={{
                  tooltip: {
                    placement: "bottom",
                    content: t`View pinned messages`,
                  },
                }}
                onClick={() =>
                  props.sidebarState!().state === "pins"
                    ? props.setSidebarState!({
                        state: "default",
                      })
                    : props.setSidebarState!({
                        state: "pins",
                      })
                }
              >
                <Symbol size={20}>keep</Symbol>
              </button>
            </Show>

            {/* zz: theater mode has no members column, only search and pins */}
            <Show
              when={
                props.sidebarState &&
                !props.callChat &&
                canIHasSidebar(props.channel)
              }
            >
              <button
                type="button"
                class={toolButton}
                aria-label={t`View members`}
                aria-pressed={
                  props.sidebarState!().state === "default" &&
                  state.layout.getSectionState(
                    LAYOUT_SECTIONS.MEMBER_SIDEBAR,
                    true,
                  )
                }
                onClick={() => {
                  if (props.sidebarState!().state === "default") {
                    state.layout.toggleSectionState(
                      LAYOUT_SECTIONS.MEMBER_SIDEBAR,
                      true,
                    );
                  } else {
                    state.layout.setSectionState(
                      LAYOUT_SECTIONS.MEMBER_SIDEBAR,
                      true,
                      true,
                    );

                    props.setSidebarState!({
                      state: "default",
                    });
                  }
                }}
                use:floating={{
                  tooltip: {
                    placement: "bottom",
                    content: t`View members`,
                  },
                }}
              >
                <Symbol size={20}>group</Symbol>
              </button>
            </Show>
          </div>
        </>
      }
    >
      <PhoneChannelHeader {...props} />
    </Show>
  );
}

/**
 * zz: MobileChat mockup header: 44px back button, two-line title
 * (name + server / online count), 44px tool buttons
 */
function PhoneChannelHeader(props: Props) {
  const { openModal } = useModals();
  const client = useClient();
  const { t } = useLingui();
  const state = useState();
  const voice = useVoice();

  const sidebar = () => props.sidebarState?.().state;

  function back() {
    const ad = state.appDrawer();
    if (ad) ad.setShown(false);
    else state.layout.toggleSectionState(LAYOUT_SECTIONS.PRIMARY_SIDEBAR, true);
  }

  function openInfo() {
    if (props.channel.type === "TextChannel" || props.channel.type === "Group")
      openModal({ type: "channel_info", channel: props.channel });
  }

  // members of this server who are online right now
  const onlineCount = createMemo(() => {
    const serverId = props.channel.serverId;
    if (!serverId) return 0;
    let count = 0;
    for (const member of client().serverMembers.values()) {
      if (member.id.server === serverId && member.user?.online) count++;
    }
    return count;
  });

  const status = () =>
    props.channel.recipient?.statusMessage((s) =>
      s === "Online"
        ? t`Online`
        : s === "Busy"
          ? t`Busy`
          : s === "Focus"
            ? t`Focus`
            : s === "Idle"
              ? t`Idle`
              : t`Offline`,
    ) ?? (props.channel.recipient?.online ? undefined : t`Offline`);

  return (
    <>
      <button
        type="button"
        class={phoneButton({ back: true })}
        aria-label={t`Back to channels`}
        onClick={back}
      >
        <Symbol size={22}>chevron_left</Symbol>
      </button>

      {/* zz: search opens a full screen with its own field (TextChannel) */}
      <div class={phoneTitle}>
        <span class={phoneName} onClick={openInfo}>
          <Switch fallback={<Trans>Saved Notes</Trans>}>
            <Match when={props.channel.type === "DirectMessage"}>
              <span class={phoneGlyph}>@</span>{" "}
              <TextWithEmoji content={props.channel.recipient?.username} />
            </Match>
            <Match when={props.channel.type !== "SavedMessages"}>
              <Show when={props.channel.type === "TextChannel"}>
                <span class={phoneGlyph}>#</span>{" "}
              </Show>
              <TextWithEmoji content={props.channel.name!} />
            </Match>
          </Switch>
        </span>
        <Switch>
          <Match when={props.channel.type === "TextChannel"}>
            <span class={phoneSub}>
              {props.channel.server?.name}
              <Show when={onlineCount()}>
                {" · "}
                {t`${onlineCount()} online`}
              </Show>
            </span>
          </Match>
          <Match when={props.channel.type === "Group"}>
            <span class={phoneSub}>
              <Plural
                value={props.channel.recipientIds.size}
                one="# member"
                other="# members"
              />
            </span>
          </Match>
          <Match
            when={
              props.channel.type === "DirectMessage" &&
              userActivity(props.channel.recipient)
            }
          >
            {(activity) => (
              <span class={phoneSub}>
                <ActivityLine activity={activity()} />
              </span>
            )}
          </Match>
          <Match when={props.channel.type === "DirectMessage" && status()}>
            <span class={phoneSub}>
              <TextWithEmoji content={status()!} />
            </span>
          </Match>
        </Switch>
      </div>

      <Show when={props.sidebarState}>
        <button
          type="button"
          class={phoneButton()}
          aria-label={t`Search`}
          aria-pressed={sidebar() === "search"}
          onClick={() =>
            props.setSidebarState!(
              sidebar() === "search"
                ? { state: "default" }
                : { state: "search", query: "" },
            )
          }
        >
          <Symbol size={20}>search</Symbol>
        </button>
      </Show>

      <Show when={props.channel.isVoice && !voice.showCard(props.channel)}>
        <button
          type="button"
          class={phoneButton()}
          aria-label={t`Join the voice channel`}
          onClick={() => voice.connect(props.channel)}
        >
          <Symbol size={20}>call</Symbol>
        </button>
      </Show>

      <Show when={props.channel.type === "Group"}>
        <button
          type="button"
          class={phoneButton()}
          aria-label={t`Add friends to group`}
          onClick={() =>
            openModal({
              type: "add_members_to_group",
              group: props.channel,
              client: client(),
            })
          }
        >
          <Symbol size={20}>person_add</Symbol>
        </button>
      </Show>

      <Show when={props.sidebarState}>
        <button
          type="button"
          class={phoneButton()}
          aria-label={t`View pinned messages`}
          aria-pressed={sidebar() === "pins"}
          onClick={() =>
            props.setSidebarState!(
              sidebar() === "pins" ? { state: "default" } : { state: "pins" },
            )
          }
        >
          <Symbol size={20}>keep</Symbol>
        </button>
      </Show>

      <Show when={props.sidebarState && canIHasSidebar(props.channel)}>
        <button
          type="button"
          class={phoneButton()}
          aria-label={t`View members`}
          aria-pressed={sidebar() === "members"}
          onClick={() =>
            props.setSidebarState!(
              sidebar() === "members"
                ? { state: "default" }
                : { state: "members" },
            )
          }
        >
          <Symbol size={20}>group</Symbol>
        </button>
      </Show>
    </>
  );
}

/**
 * zz: MobileChat mockup: 44×44 buttons, radius 10, #a9adb6 (back is #ecedef)
 */
const phoneButton = cva({
  base: {
    flexShrink: 0,
    width: "44px",
    height: "44px",
    display: "grid",
    placeItems: "center",
    border: 0,
    borderRadius: "10px",
    cursor: "pointer",
    color: "var(--md-sys-color-on-surface-variant)",
    background: "transparent",
    "&[aria-pressed=true]": {
      color: "var(--md-sys-color-on-surface)",
      background: "var(--md-sys-color-surface-container-highest)",
    },
  },
  variants: {
    back: {
      true: { color: "var(--md-sys-color-on-surface)" },
    },
  },
});

const phoneTitle = css({
  flexGrow: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
});

const phoneName = css({
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  fontSize: "16px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface)",
  cursor: "pointer",
});

const phoneGlyph = css({
  color: "var(--md-sys-color-outline)",
});

const phoneSub = css({
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  fontSize: "12px",
  fontWeight: 400,
  color: "var(--md-sys-color-on-surface-variant)",
});

const SearchBox = styled("input", {
  base: {
    flexGrow: 1,
    minWidth: 0,
    padding: 0,
    border: 0,
    outline: 0,
    fontFamily: "inherit",
    fontSize: "13px",
    color: "var(--md-sys-color-on-surface)",
    background: "transparent",
    "&::placeholder": {
      color: "var(--md-sys-color-outline)",
    },
  },
});

/**
 * zz: Main mockup search: 220x32, icon, field, keyboard hint
 */
const searchField = css({
  display: "flex",
  alignItems: "center",
  gap: "8px",
  width: "220px",
  height: "32px",
  paddingInline: "10px",
  boxSizing: "border-box",
  borderRadius: "8px",
  cursor: "text",
  color: "var(--md-sys-color-outline)",
  background: "var(--md-sys-color-surface-container-lowest)",
  "&:focus-within": {
    outline: "2px solid var(--md-sys-color-primary)",
  },
});

const kbd = css({
  flexShrink: 0,
  padding: "0 4px",
  borderRadius: "4px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  fontFamily: "var(--fonts-monospace)",
  fontSize: "11px",
  color: "var(--md-sys-color-outline)",
});

const tools = css({
  display: "flex",
  alignItems: "center",
  gap: "4px",
});

const toolButton = css({
  width: "36px",
  height: "36px",
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface-variant)",
  background: "transparent",
  "&:hover": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container)",
  },
  "&[aria-pressed=true]": {
    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-highest)",
  },
});

const glyph = css({
  fontSize: "20px",
  lineHeight: 1,
  color: "var(--md-sys-color-outline)",
});

const channelName = css({
  fontSize: "15px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface)",
  cursor: "pointer",
});

const topic = css({
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

/**
 * Vertical divider between name and topic
 */
const Divider = styled("div", {
  base: {
    flexShrink: 0,
    width: "1px",
    height: "18px",
    backgroundColor: "var(--md-sys-color-outline-variant)",
  },
});

/**
 * Link for the description
 */
const descriptionLink = css({
  minWidth: 0,
});

const mobileOverflow = css({
  _phone: {
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});
