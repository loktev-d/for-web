import {
  Match,
  Show,
  Switch,
  createEffect,
  createSignal,
  on,
  onCleanup,
} from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";
import { decodeTime, ulid } from "ulid";

import { DraftMessages, Messages } from "@revolt/app";
import { CompositionInfo } from "@revolt/app/interface/channels/text/CompositionInfo";
import { useClient } from "@revolt/client";
import { useDevice } from "@revolt/common";
import { Keybind, KeybindAction, createKeybind } from "@revolt/keybinds";
import { useNavigate, useSmartParams } from "@revolt/routing";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { LAYOUT_SECTIONS } from "@revolt/state/stores/Layout";
import {
  BelowFloatingHeader,
  Header,
  NewMessages,
  Symbol,
  Text,
  main,
} from "@revolt/ui";
import {
  VoiceChannelCallCardMount,
  channelHasVideo,
} from "@revolt/ui/components/features/voice/callCard/VoiceCallCard";

import { ChannelHeader } from "../ChannelHeader";
import { ChannelPageProps } from "../ChannelPage";

import { Channel } from "@stoat/lib";
import { MessageComposition } from "./Composition";
import { isLargeServer } from "./largeServer";
import { MemberSidebar } from "./MemberSidebar";
import { TextSearchSidebar } from "./TextSearchSidebar";

/**
 * State of the channel sidebar
 */
export type SidebarState =
  | {
      state: "search";
      query: string;
    }
  | {
      state: "pins";
    }
  | {
      state: "default";
    };

export function canIHasSidebar(ch: Channel) {
  return !["SavedMessages", "DirectMessage"].includes(ch.type);
}

/**
 * Channel component
 */
export function TextChannel(props: ChannelPageProps) {
  const state = useState();
  const client = useClient();
  const { t } = useLingui();

  // Last unread message id
  const [lastId, setLastId] = createSignal<string>();

  // Read highlighted message id from parameters
  const params = useSmartParams();
  const navigate = useNavigate();

  /**
   * Message id to be highlighted
   * @returns Message Id
   */
  const highlightMessageId = () => params().messageId;

  const { layout } = useDevice();
  const voice = useVoice();
  const phone = () => layout() === "phone";

  // zz: in this channel's call on a phone the call card is the whole screen
  // (MobileCall mockup) until it is collapsed to show the chat
  const phoneCallScreen = () =>
    phone() &&
    voice.channel()?.id === props.channel.id &&
    voice.layout() !== "collapsed";

  const canConnect = () =>
    props.channel.isVoice && props.channel.havePermission("Connect");

  // zz: Call mockup: in this channel's call with a screen or camera on, the
  // call takes the room and the chat moves to a 340px column on the right;
  // under 1280px that column is hidden until the header's chat button
  const theater = () =>
    !phone() &&
    voice.channel()?.id === props.channel.id &&
    voice.layout() !== "collapsed" &&
    voice.layout() !== "fullscreen" &&
    channelHasVideo(props.channel);

  const wideQuery = window.matchMedia("(min-width: 1280px)");
  const [wide, setWide] = createSignal(wideQuery.matches);
  const onWide = (e: MediaQueryListEvent) => setWide(e.matches);
  wideQuery.addEventListener("change", onWide);
  onCleanup(() => wideQuery.removeEventListener("change", onWide));

  const [callChatChoice, setCallChatChoice] = createSignal<boolean>();
  const callChatShown = () => callChatChoice() ?? wide();
  createEffect(on(wide, () => setCallChatChoice(), { defer: true }));

  // Get a reference to the message box's load latest function
  let jumpToBottomRef: ((nearby?: string) => void) | undefined;

  const [atEndFor, setAtEndFor] = createSignal("");

  const isAtEnd = () => atEndFor() === props.channel.id;

  // Store last unread message ID on change and mark the channel as read.
  createEffect(
    on(
      () => ({
        id: props.channel.id,
        unread: props.channel.unread,
        atEnd: isAtEnd(),
      }),
      ({ id, unread, atEnd }, prev) => {
        const entered = !prev || prev.id !== id;

        if (entered) {
          // Anchor the new channel's first unread position (or clear the
          // previous channel's anchor when there is none).
          setLastId(
            unread
              ? (client().channelUnreads.get(id)?.lastMessageId as string)
              : undefined,
          );
        }

        if (unread && atEnd) {
          if (document.hasFocus()) {
            // acknowledge the message
            props.channel.ack();
          } else if (!lastId()) {
            // otherwise mark just below the latest message as the last
            // read location (taking away one second from the seed)
            setLastId(ulid(decodeTime(props.channel.lastMessageId!) - 1));
          }
        }
      },
    ),
  );

  // Mark as read on re-focus
  function onFocus() {
    if (props.channel.unread && isAtEnd()) {
      props.channel.ack();
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") onFocus();
  }

  // Chromium + webkit
  window.addEventListener("focus", onFocus);
  // Gecko
  document.addEventListener("focus", onFocus);
  // Mobile (eg. unlock screen)
  document.addEventListener("visibilitychange", onVisibilityChange);
  onCleanup(() => {
    // Mobile
    document.removeEventListener("visibilitychange", onVisibilityChange);
    // Gecko
    document.removeEventListener("focus", onFocus);
    // Chromium + webkit
    window.removeEventListener("focus", onFocus);
  });

  // Register ack/jump latest
  createKeybind(KeybindAction.CHAT_JUMP_END, () => {
    // Mark channel as read if not already
    if (props.channel.unread) {
      props.channel.ack();
    }

    // Clear the last unread id
    if (lastId()) {
      setLastId(undefined);
    }

    // Scroll to the bottom
    jumpToBottomRef?.();
  });

  // Sidebar scroll target
  let sidebarScrollTargetElement!: HTMLDivElement;

  // Sidebar state
  const [sidebarState, setSidebarState] = createSignal<SidebarState>({
    state: "default",
  });

  // todo: in the future maybe persist per ID?
  createEffect(
    on(
      () => props.channel.id,
      () => {
        setSidebarState({ state: "default" });
        // zz: on a phone the members screen does not follow you to the next
        // channel
        if (phone())
          state.layout.setSectionState(
            LAYOUT_SECTIONS.MEMBER_SIDEBAR,
            false,
            true,
          );
      },
    ),
  );

  // zz: on a phone the side panels are full screens over the chat
  let phoneScrollTargetElement!: HTMLDivElement;

  const phonePanel = () =>
    sidebarState().state !== "default"
      ? sidebarState().state
      : state.layout.getSectionState(LAYOUT_SECTIONS.MEMBER_SIDEBAR, true) &&
          canIHasSidebar(props.channel)
        ? "members"
        : undefined;

  function closePhonePanel() {
    setSidebarState({ state: "default" });
    state.layout.setSectionState(LAYOUT_SECTIONS.MEMBER_SIDEBAR, false, true);
  }

  // If this is a server text channel, sync the members
  // todo: useQuery
  createEffect(
    on(
      () => props.channel.serverId,
      (serverId, prevServerId) =>
        // This effect tracks channel, not serverId, therefore we must ensure the old serverId
        // is not the same as the current serverId
        prevServerId !== serverId &&
        props.channel.type === "TextChannel" &&
        props.channel.server?.syncMembers(isLargeServer(props.channel.server)),
    ),
  );

  return (
    <Content>
      {/* zz: Main mockup: the header sits over the chat only, the members
          column runs from the top */}
      <div class={chatColumn}>
        {/* zz: on a phone the call screen brings its own header */}
        <Show when={!phoneCallScreen()}>
          <Header
            placement="primary"
            // zz: MobileChat mockup: 56px, 0 6px, 4px apart
            css={{
              _phone: { height: "56px", paddingInline: "6px", gap: "4px" },
            }}
          >
            <ChannelHeader
              channel={props.channel}
              sidebarState={sidebarState}
              setSidebarState={setSidebarState}
              callChat={
                theater()
                  ? {
                      shown: callChatShown,
                      toggle: () => setCallChatChoice(!callChatShown()),
                    }
                  : undefined
              }
            />
          </Header>
        </Show>
        <main class={main()} classList={{ [theaterRow]: theater() }}>
          <Show
            when={canConnect()}
            fallback={
              <BelowFloatingHeader>
                <div>
                  <NewMessages
                    lastId={lastId}
                    jumpBack={() => navigate(lastId()!)}
                    dismiss={() => setLastId()}
                  />
                </div>
              </BelowFloatingHeader>
            }
          >
            <VoiceChannelCallCardMount
              channel={props.channel}
              theater={theater()}
            />
          </Show>

          <div
            class={chatPane({
              theater: theater()
                ? callChatShown()
                  ? "side"
                  : "hidden"
                : undefined,
            })}
          >
            <Messages
              channel={props.channel}
              lastReadId={lastId}
              pendingMessages={(pendingProps) => (
                <DraftMessages
                  channel={props.channel}
                  tail={pendingProps.tail}
                  sentIds={pendingProps.ids}
                />
              )}
              highlightedMessageId={highlightMessageId}
              clearHighlightedMessage={() => navigate(".")}
              jumpToBottomRef={(ref) => (jumpToBottomRef = ref)}
              atEndFor={[atEndFor, setAtEndFor]}
            />

            {/* zz: on a phone the typing row sits above the composer */}
            <Show when={phone()}>
              <CompositionInfo channel={props.channel} />
            </Show>
            <MessageComposition
              channel={props.channel}
              onMessageSend={() => jumpToBottomRef?.()}
            />
            <Show when={!phone()}>
              <CompositionInfo channel={props.channel} />
            </Show>
          </div>
        </main>
      </div>
      <Show
        when={
          !phone() &&
          !theater() &&
          ((state.layout.getSectionState(
            LAYOUT_SECTIONS.MEMBER_SIDEBAR,
            true,
          ) &&
            canIHasSidebar(props.channel)) ||
            sidebarState().state !== "default")
        }
      >
        <div
          ref={sidebarScrollTargetElement}
          use:scrollable={{
            direction: "y",
            showOnHover: true,
            class: sidebar(),
          }}
          style={{
            width: sidebarState().state !== "default" ? "360px" : "",
          }}
        >
          <Switch
            fallback={
              <MemberSidebar
                channel={props.channel}
                scrollTargetElement={sidebarScrollTargetElement}
                isLargeServer={isLargeServer(props.channel.server)}
              />
            }
          >
            <Match when={sidebarState().state === "search"}>
              <WideSidebarContainer>
                <SidebarTitle>
                  <Text class="label" size="large">
                    Search Results
                  </Text>
                </SidebarTitle>
                <TextSearchSidebar
                  channel={props.channel}
                  query={{
                    query: (sidebarState() as { query: string }).query,
                  }}
                />
              </WideSidebarContainer>
            </Match>
            <Match when={sidebarState().state === "pins"}>
              <WideSidebarContainer>
                <SidebarTitle>
                  <Text class="label" size="large">
                    Pinned Messages
                  </Text>
                </SidebarTitle>
                <TextSearchSidebar
                  channel={props.channel}
                  query={{ pinned: true, sort: "Latest" }}
                />
              </WideSidebarContainer>
            </Match>
          </Switch>

          <Show when={sidebarState().state !== "default"}>
            <Keybind
              keybind={KeybindAction.CLOSE_SIDEBAR}
              onPressed={() => setSidebarState({ state: "default" })}
            />
          </Show>
        </div>
      </Show>
      <Show when={phone() && phonePanel()}>
        <div class={phoneScreen}>
          <header class={phoneHeader}>
            <button
              type="button"
              class={phoneBack}
              aria-label={t`Back`}
              onClick={closePhonePanel}
            >
              <Symbol size={22}>arrow_back_ios_new</Symbol>
            </button>
            <h1>
              <Switch fallback={<Trans>Members</Trans>}>
                <Match when={phonePanel() === "search"}>
                  <Trans>Search</Trans>
                </Match>
                <Match when={phonePanel() === "pins"}>
                  <Trans>Pinned Messages</Trans>
                </Match>
              </Switch>
            </h1>
          </header>
          <Show when={phonePanel() === "search"}>
            <div class={phoneSearchRow}>
              <label class={phoneSearch}>
                <Symbol size={20}>search</Symbol>
                <input
                  autofocus
                  class={phoneSearchInput}
                  placeholder={t`Search`}
                  value={(sidebarState() as { query: string }).query}
                  onChange={(e) =>
                    setSidebarState({
                      state: "search",
                      query: e.currentTarget.value,
                    })
                  }
                />
              </label>
            </div>
          </Show>
          <div ref={phoneScrollTargetElement} class={phoneScroll}>
            <Switch
              fallback={
                <MemberSidebar
                  channel={props.channel}
                  scrollTargetElement={phoneScrollTargetElement}
                  isLargeServer={isLargeServer(props.channel.server)}
                />
              }
            >
              <Match when={phonePanel() === "search"}>
                <div class={phoneMessages}>
                  <TextSearchSidebar
                    channel={props.channel}
                    query={{
                      query: (sidebarState() as { query: string }).query,
                    }}
                  />
                </div>
              </Match>
              <Match when={phonePanel() === "pins"}>
                <div class={phoneMessages}>
                  <TextSearchSidebar
                    channel={props.channel}
                    query={{ pinned: true, sort: "Latest" }}
                  />
                </div>
              </Match>
            </Switch>
          </div>
          <Keybind
            keybind={KeybindAction.CLOSE_SIDEBAR}
            onPressed={closePhonePanel}
          />
        </div>
      </Show>
    </Content>
  );
}

/**
 * zz: the main area turns into a row in theater mode (call | chat)
 */
const theaterRow = css({ flexDirection: "row !important" });

/**
 * zz: messages and composer; a 340px column next to the call in theater
 */
const chatPane = cva({
  base: {
    flexGrow: 1,
    minWidth: 0,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
  },
  variants: {
    theater: {
      side: {
        flexGrow: 0,
        flexShrink: 0,
        width: "340px",
        borderLeft: "1px solid #23252b",
      },
      hidden: { display: "none" },
    },
  },
});

const chatColumn = css({
  flexGrow: 1,
  minWidth: 0,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
});

/**
 * Main content row layout
 */
const Content = styled("div", {
  base: {
    display: "flex",
    flexDirection: "row",
    flexGrow: 1,
    minWidth: 0,
    minHeight: 0,
  },
});

/**
 * Base styles
 */
const sidebar = cva({
  base: {
    flexShrink: 0,
    width: "var(--layout-width-channel-sidebar)",
    // zz: members column on its own darker surface, like the mockup
    background: "var(--md-sys-color-surface-container-low)",
    // color: "var(--colours-sidebar-channels-foreground)",
    // background: "var(--colours-sidebar-channels-background)",
  },
});

/**
 * Container styles
 */
const WideSidebarContainer = styled("div", {
  base: {
    paddingRight: "var(--gap-md)",
    width: "360px",
  },
});

/**
 * Sidebar title
 */
const SidebarTitle = styled("div", {
  base: {
    padding: "var(--gap-md)",
    color: "var(--md-sys-color-on-surface)",
  },
});

/**
 * zz: phone side panel: a full screen over the chat (and the tab bar)
 */
const phoneScreen = css({
  position: "fixed",
  inset: 0,
  zIndex: 10,
  display: "flex",
  flexDirection: "column",
  width: "100vw",
  height: "100dvh",
  color: "var(--md-sys-color-on-surface)",
  background: "var(--md-sys-color-surface-container-low)",
});

/**
 * zz: same as the phone settings header: 56px, 0 6px, 44px back, 18/600 title
 */
const phoneHeader = css({
  position: "sticky",
  top: 0,
  zIndex: 3,
  flexShrink: 0,
  height: "56px",
  display: "flex",
  alignItems: "center",
  gap: "4px",
  padding: "0 6px",
  background: "var(--md-sys-color-surface-container-low)",
  "& h1": {
    margin: 0,
    fontSize: "18px",
    fontWeight: 600,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

const phoneBack = css({
  width: "44px",
  height: "44px",
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  borderRadius: "10px",
  border: 0,
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  cursor: "pointer",
});

const phoneScroll = css({
  flexGrow: 1,
  minHeight: 0,
  overflowY: "auto",
  overscrollBehavior: "contain",
});

const phoneMessages = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  padding: "8px 12px 16px",
});

const phoneSearchRow = css({
  flexShrink: 0,
  padding: "4px 12px 8px",
});

/**
 * zz: 44px touch-sized search field
 */
const phoneSearch = css({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  height: "44px",
  paddingInline: "12px",
  boxSizing: "border-box",
  borderRadius: "10px",
  cursor: "text",
  color: "var(--md-sys-color-outline)",
  background: "var(--md-sys-color-surface-container-lowest)",
  "&:focus-within": {
    outline: "2px solid var(--md-sys-color-primary)",
  },
});

const phoneSearchInput = css({
  flexGrow: 1,
  minWidth: 0,
  padding: 0,
  border: 0,
  outline: 0,
  fontFamily: "inherit",
  // 16px keeps iOS from zooming in on focus
  fontSize: "16px",
  color: "var(--md-sys-color-on-surface)",
  background: "transparent",
  "&::placeholder": {
    color: "var(--md-sys-color-outline)",
  },
});
