import {
  createContext,
  createEffect,
  createSignal,
  JSX,
  Match,
  on,
  onCleanup,
  onMount,
  Show,
  Switch,
  useContext,
} from "solid-js";
import { Portal } from "solid-js/web";

import { createResizeObserver } from "@solid-primitives/resize-observer";
import { Channel } from "@stoat/lib";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useDevice } from "@revolt/common";
import { useVoice } from "@revolt/rtc";
import { VoiceLayout } from "@revolt/rtc/state";
import { useState } from "@revolt/state";
import { SlideState } from "@revolt/ui/components/navigation/SlideDrawer";

import { VoiceCallCardActiveRoom } from "./VoiceCallCardActiveRoom";
import { VoiceCallCardPiP } from "./VoiceCallCardPiP";
import { VoiceCallCardPreview } from "./VoiceCallCardPreview";

type Mode = "floating" | "moving";
type FloatType = "tl" | "tr" | "bl" | "br";

type Info = {
  channel: Channel;
  pos: DOMRect;
  parentRect: DOMRect;
  drawer?: SlideState;
};

const PAD = 16,
  PAD_X = `${PAD}px`,
  PAD_Y = `${PAD + 56}px`;

const callCardContext = createContext<(info?: Info) => void>();

/** Voice call card context */
export function VoiceCallCardContext(props: { children: JSX.Element }) {
  const voice = useVoice();
  const device = useDevice();
  const inCall = () => !!voice.channel();

  const [mode, setMode] = createSignal<Mode>();
  const [info, setInfo] = createSignal<Info>();

  // zz: CallPip mockup: the mini-player is for video only (the sidebar
  // shows a voice-only call); closing it lasts until the call is opened
  const callHasVideo = () => {
    const channel = voice.channel();
    return !!channel && channelHasVideo(channel);
  };
  const [pipClosed, setPipClosed] = createSignal(false);

  // zz: when the call ends the stage stays for a moment as an empty frame
  // while the card's height runs down to its new slot (folds up)
  // (only on the page of the channel whose call ended, not on another
  // channel's strip)
  const [closingId, setClosingId] = createSignal<string>();
  let lastCallId: string | undefined;
  let closingTimer: ReturnType<typeof setTimeout> | undefined;
  createEffect(() => {
    const now = voice.channel()?.id;
    if (lastCallId && !now) {
      setClosingId(lastCallId);
      clearTimeout(closingTimer);
      closingTimer = setTimeout(() => setClosingId(undefined), 340);
    } else if (now) setClosingId(undefined);
    lastCallId = now;
  });
  onCleanup(() => clearTimeout(closingTimer));
  createEffect(() => {
    if (info() || !inCall()) setPipClosed(false);
  });

  let ref: HTMLDivElement | undefined,
    events: AbortController | null,
    pid = 0,
    ofsX = 0,
    ofsY = 0;

  function mouseDown(e: PointerEvent) {
    pid = e.pointerId;
    if (mode() === "floating") {
      const pos = ref!.getBoundingClientRect();
      ofsX = e.clientX - pos.x;
      ofsY = e.clientY - pos.y;
      setMode("moving");
      addEvents();
    }
  }

  function mouseMove(e: PointerEvent) {
    if (e.pointerId !== pid) return;
    e.preventDefault();
    const x = e.clientX - ofsX,
      y = e.clientY - ofsY;
    ref!.style.transform = `translate(${x}px, ${y}px)`;
  }

  function mouseUp(e: PointerEvent) {
    if (e.pointerId !== pid) return;
    const sty = ref!.style,
      pos = ref!.getBoundingClientRect(),
      left = e.clientX - ofsX + pos.width / 2 < innerWidth / 2,
      top = e.clientY - ofsY + pos.height / 2 < innerHeight / 2;

    sty.transition = "all .2s cubic-bezier(0, 1.5, 0.85, 0.8)";
    setFloat(left ? (top ? "tl" : "bl") : top ? "tr" : "br");
    //Reset CSS transition on next render pass
    setTimeout(() => (sty.transition = ""), 1);
    resetEvents();
  }

  function addEvents() {
    if (events) return;
    events = new AbortController();
    const opt = { passive: false, signal: events.signal };
    document.addEventListener("pointermove", mouseMove, opt);
    document.addEventListener("pointerup", mouseUp, opt);
  }

  function resetEvents() {
    events?.abort();
    events = null;
  }

  createEffect(() => {
    const inf = info();
    if (!ref) return;
    const sty = ref.style;
    resetEvents();

    //Set mode based on state
    if (voice.layout() === "fullscreen") {
      sty.transform = ``;
      sty.width = `100%`;
      sty.height = "";
      setMode();
    } else if (
      // zz: on a phone the call is the whole chat area (MobileCall mockup),
      // or a full-width 56px bar over the chat once collapsed
      device.layout() === "phone" &&
      inCall() &&
      voice.layout() !== "expanded" &&
      inf?.parentRect &&
      (!inf.drawer || inf.drawer === SlideState.SHOWN)
    ) {
      sty.transform = `translate(${inf.parentRect.x}px, ${inf.parentRect.y}px)`;
      sty.width = `${inf.parentRect.width}px`;
      sty.height =
        voice.layout() === "collapsed" ? "56px" : `${inf.parentRect.height}px`;
      setMode();
    } else if (
      device.layout() === "phone" &&
      voice.layout() === "expanded" &&
      inf?.parentRect &&
      (!inf.drawer || inf.drawer === SlideState.SHOWN)
    ) {
      sty.transform = `translate(${inf.parentRect.x}px, ${inf.parentRect.y}px)`;
      sty.width = `${inf.parentRect.width}px`;
      sty.height = `${inf.parentRect.height}px`;
      setMode();
    } else if (inf?.pos && (!inf.drawer || inf.drawer === SlideState.SHOWN)) {
      // zz: the page reserves a slot for the card (strip, docked stage,
      // collapsed bar or the theater stage), the card covers exactly it
      sty.transform = `translate(${inf.pos.x}px, ${inf.pos.y}px)`;
      sty.width = `${inf.pos.width}px`;
      sty.height = `${inf.pos.height}px`;
      setMode();
    } else if (!inCall()) {
      const y = inf?.pos.y ?? ref.getBoundingClientRect().y;
      sty.transform = `translate(${innerWidth + 50}px, ${y}px)`;
      sty.width = "";
      sty.height = "";
      setMode();
    } else if (!mode()) setFloat("tr");
  });

  const channel = () => info()?.channel;

  function setFloat(float: FloatType) {
    const sty = ref!.style,
      x = float[1] === "l" ? PAD_X : `calc(100vw - var(--flt-w) - ${PAD_X})`,
      y =
        float[0] === "t"
          ? `calc(var(--inset-top) + ${PAD_Y})`
          : `calc(100dvh - var(--inset-bottom) - var(--flt-h) - ${PAD_Y})`;
    sty.transform = `translate(${x}, ${y})`;
    sty.width = "";
    sty.height = "";
    setMode("floating");
  }

  onCleanup(resetEvents);

  onMount(() => {
    document
      .getElementById("floating")
      ?.addEventListener("fullscreenchange", () => {
        if (!document.fullscreenElement) voice.resetLayout();
      });
  });

  createEffect(() => {
    if (voice.layout() === "fullscreen" && inCall()) {
      if (
        !document
          .getElementById("floating")
          ?.isSameNode(document.fullscreenElement)
      ) {
        if (document.fullscreenElement) {
          document.exitFullscreen();
        }
        // iPhone has no element fullscreen, so stick to the CSS layout there
        const floating = document.getElementById("floating");
        if (floating?.requestFullscreen) {
          floating.requestFullscreen().catch(() => {});
        }
      }
    } else if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  });

  return (
    <callCardContext.Provider value={setInfo}>
      {props.children}
      <Portal mount={document.getElementById("floating")! as HTMLDivElement}>
        <Float
          ref={ref}
          mode={mode()}
          onPointerDown={mouseDown}
          fullscreen={voice.layout() === "fullscreen"}
        >
          <Switch>
            <Match when={mode() && inCall() && callHasVideo() && !pipClosed()}>
              <VoiceCallCardPiP onClose={() => setPipClosed(true)} />
            </Match>
            <Match when={channel()}>
              <VoiceCallCard
                channel={channel()!}
                inCall={inCall()}
                closing={closingId() === channel()!.id}
                showCard={voice.showCard(channel()!)}
                layout={voice.layout()}
              />
            </Match>
          </Switch>
        </Float>
      </Portal>
    </callCardContext.Provider>
  );
}

const Float = styled("div", {
  base: {
    // Anchor to the viewport, the transform below does the positioning
    position: "fixed",
    top: 0,
    left: 0,
    zIndex: 10,
    pointerEvents: "none",
    transition: "all .3s cubic-bezier(1, 0, 0, 1)",
    height: "40vh",
    touchAction: "none",
  },
  variants: {
    mode: {
      floating: { cursor: "grab" },
      moving: {
        cursor: "grabbing",
        transition: "none",
      },
    },
    fullscreen: {
      true: {
        zIndex: 90,
        height: "100dvh",
        top: 0,
        // Width is set by floating logic in effect above
      },
    },
  },
  compoundVariants: [
    {
      mode: ["floating", "moving"],
      css: {
        // zz: CallPip mockup: 352px wide, 16:9 video over a 48px footer
        "--flt-w": "352px",
        "--flt-h": "246px",
        width: "var(--flt-w)",
        height: "var(--flt-h)",
      },
    },
  ],
});

/** zz: someone in the channel shows a screen or a camera */
export function channelHasVideo(channel: Channel) {
  for (const participant of channel.voiceParticipants.values()) {
    if (participant.isScreensharing() || participant.isCamera()) return true;
  }
  return false;
}

const CALL_HEIGHT_KEY = "zz.callHeight";
const CALL_HEIGHT_MIN = 180;
/** room the docked stage leaves for the messages and the composer */
const CALL_HEIGHT_CHAT = 220;
const savedCallHeight = Number(localStorage.getItem(CALL_HEIGHT_KEY));
const [callHeight, setCallHeight] = createSignal(
  Number.isFinite(savedCallHeight) && savedCallHeight >= CALL_HEIGHT_MIN
    ? savedCallHeight
    : 270,
);

/**
 * 'Marker' to send position information for mounting the floating call card
 *
 * zz: off the phone call screen it reserves the card's place in the page, so
 * the card never covers the chat: a 64px strip when not in the call, the
 * docked stage (height dragged by the handle under it) in the call, a 56px
 * bar when collapsed, and all the room left of the chat in theater mode
 */
export function VoiceChannelCallCardMount(props: {
  channel: Channel;
  theater?: boolean;
}) {
  const voice = useVoice();
  const state = useState();
  const device = useDevice();
  const setInfo = useContext(callCardContext)!;
  let ref: HTMLDivElement | undefined;

  // zz: the saved height came from some other window size; never let it
  // squeeze the chat below CALL_HEIGHT_CHAT here
  const [roomHeight, setRoomHeight] = createSignal(innerHeight);
  const dockedHeight = () =>
    Math.max(
      CALL_HEIGHT_MIN,
      Math.min(callHeight(), roomHeight() - CALL_HEIGHT_CHAT),
    );

  const inThisCall = () => voice.channel()?.id === props.channel.id;

  const slot = () => {
    if (device.layout() === "phone" && inThisCall()) return "phone";
    if (!voice.showCard(props.channel) || (voice.channel() && !inThisCall()))
      return "none";
    if (!inThisCall()) return "strip";
    if (voice.layout() === "collapsed") return "collapsed";
    return props.theater ? "theater" : "docked";
  };

  function updateInfo() {
    const vc = voice.channel();
    setInfo(
      !vc || vc.id === props.channel.id
        ? {
            channel: props.channel,
            pos: ref!.getBoundingClientRect(),
            parentRect:
              ref!.parentElement!.parentElement!.getBoundingClientRect(),
            drawer: state.appDrawer()?.state,
          }
        : undefined,
    );
  }

  createEffect(on([slot, dockedHeight, () => props.theater], updateInfo));

  onMount(() => {
    const target = ref?.parentElement?.parentElement;
    if (!target) return;

    setRoomHeight(target.clientHeight || innerHeight);
    createResizeObserver(target, () => {
      setRoomHeight(target.clientHeight || innerHeight);
      updateInfo();
    });
    createResizeObserver(ref!, updateInfo);
  });
  onCleanup(() => {
    setInfo();
  });

  /** drag the handle to set the docked stage height */
  function resize(e: PointerEvent) {
    const handle = e.currentTarget as HTMLElement;
    const start = e.clientY;
    const from = dockedHeight();
    const max = Math.max(CALL_HEIGHT_MIN, roomHeight() - CALL_HEIGHT_CHAT);
    handle.setPointerCapture(e.pointerId);

    const move = (ev: PointerEvent) =>
      setCallHeight(
        Math.round(
          Math.min(max, Math.max(CALL_HEIGHT_MIN, from + ev.clientY - start)),
        ),
      );
    // zz: a cancelled touch or pen drag ends the drag too
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      handle.removeEventListener("lostpointercapture", up);
      localStorage.setItem(CALL_HEIGHT_KEY, String(callHeight()));
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
    handle.addEventListener("lostpointercapture", up);
  }

  return (
    <div class={mount({ slot: slot() })}>
      <div
        ref={ref!}
        class={mountSlot({ slot: slot() })}
        style={slot() === "docked" ? { height: `${dockedHeight()}px` } : {}}
      />
      <Show when={slot() === "docked"}>
        <div
          class={resizeHandle}
          role="separator"
          aria-orientation="horizontal"
          onPointerDown={resize}
        >
          <span />
        </div>
      </Show>
    </div>
  );
}

const mount = cva({
  base: { flexShrink: 0, display: "flex", flexDirection: "column" },
  variants: {
    slot: {
      phone: {},
      none: {},
      // the strip floats over the top of the messages, which scroll on
      // behind it and show through the gaps around it
      strip: { position: "relative", height: 0, zIndex: 1 },
      docked: { padding: "14px 16px 0" },
      collapsed: { padding: "12px 16px 4px" },
      theater: { flexGrow: 1, minWidth: 0, padding: "14px 16px 16px" },
    },
  },
});

const mountSlot = cva({
  base: { flexShrink: 0 },
  variants: {
    slot: {
      phone: {},
      none: {},
      // CallIdle mockup: 64px, 14px from the header, 16px from the sides
      strip: {
        position: "absolute",
        top: "14px",
        left: "16px",
        right: "16px",
        height: "64px",
      },
      docked: {},
      collapsed: { height: "56px" },
      theater: { flexGrow: 1, minHeight: 0 },
    },
  },
});

const resizeHandle = css({
  height: "14px",
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "row-resize",
  touchAction: "none",
  "& > span": {
    width: "36px",
    height: "4px",
    borderRadius: "2px",
    background: "#3a3d44",
    transition: "background var(--transitions-fast)",
  },
  "&:hover > span": { background: "var(--md-sys-color-outline)" },
});

/**
 * Call card
 */
function VoiceCallCard(props: {
  channel: Channel;
  inCall: boolean;
  closing: boolean;
  showCard: boolean;
  layout: VoiceLayout;
}) {
  const device = useDevice();
  // zz: phone call screen: edge to edge, no rounding, darkest surface
  const phone = () => device.layout() === "phone" && props.inCall;

  return (
    <Show when={props.showCard || props.closing}>
      <Base layout={props.layout as never} phone={phone()}>
        <Card
          active={props.inCall || props.closing}
          layout={props.layout}
          phone={phone()}
        >
          <Show
            when={props.inCall}
            fallback={
              <Show when={!props.closing}>
                <VoiceCallCardPreview channel={props.channel} />
              </Show>
            }
          >
            <VoiceCallCardActiveRoom />
          </Show>
        </Card>
      </Base>
    </Show>
  );
}

const Base = styled("div", {
  base: {
    left: 0,
    // zz: the card floats over the message list; fill the gap above and
    // around it with the chat background so messages do not show through
    top: 0,

    width: "100%",
    height: "100%",
    position: "absolute",

    zIndex: 2,
    userSelect: "none",
    pointerEvents: "none",

    display: "flex",
    alignItems: "center",
    flexDirection: "column",
    transition: "all var(--transitions-medium)",
  },
  variants: {
    layout: {
      fullscreen: {
        top: 0,
        height: "100%",
        padding: 0,
      },
      expanded: {
        top: 0,
        height: "100%",
        padding: 0,
      },
      collapsed: {},
    },
    phone: {
      true: {
        _phone: { padding: 0, background: "transparent" },
      },
    },
  },
});

const Card = styled("div", {
  base: {
    pointerEvents: "all",
    overflow: "hidden",

    maxWidth: "100%",
    transition: "var(--transitions-fast) all",
    transitionTimingFunction: "ease-in-out",

    borderRadius: "var(--borderRadius-lg)",
    background: "var(--md-sys-color-surface-container-high)",
    color: "var(--md-sys-color-on-surface)",
  },
  variants: {
    active: {
      // zz: CallDocked mockup: the stage on #0e0f12, 12px corners
      true: {
        width: "100%",
        height: "100%",
        borderRadius: "12px",
        background: "#0e0f12",
      },
      // zz: CallIdle mockup: a full-width strip on #121316, 1px #23252b
      false: {
        width: "100%",
        height: "100%",
        borderRadius: "12px",
        background: "#121316",
        boxShadow: "inset 0 0 0 1px #23252b",
      },
    },
    layout: {
      fullscreen: {
        borderRadius: 0,
      },
      expanded: {
        borderRadius: "var(--borderRadius-xl)",
      },
      collapsed: {},
    },
    phone: {
      true: {
        _phone: {
          borderRadius: 0,
          background: "var(--md-sys-color-surface-container-lowest)",
        },
      },
    },
  },
});
