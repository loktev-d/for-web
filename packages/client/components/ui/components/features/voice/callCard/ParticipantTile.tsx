import { createSignal, Show } from "solid-js";
import {
  TrackReference,
  useEnsureParticipant,
  useIsMuted,
  useIsSpeaking,
  useTrackRefContext,
  VideoTrack,
} from "solid-livekit-components";

import { useLingui } from "@lingui/solid/macro";
import { Track } from "livekit-client";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { UserContextMenu } from "@revolt/app";
import { useUser } from "@revolt/markdown/users";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { Avatar } from "@revolt/ui/components/design";
import { Row } from "@revolt/ui/components/layout";
import { OverflowingText } from "@revolt/ui/components/utils";
import { Symbol } from "@revolt/ui/components/utils/Symbol";
import { useAvatarTint } from "@revolt/ui/components/utils/avatarTint";

import { VoiceStatefulUserIcons } from "../VoiceStatefulUserIcons";

import { useStreamStats } from "./streamStats";
import { useStreamViewers } from "./streamViewers";

type TileProps = {
  focus?: boolean;
  /**
   * zz: phone call screen (MobileCall mockup): a 132px grid tile or the
   * full-width stream stage
   */
  phone?: "tile" | "stage";
};

/**
 * Individual participant tile
 */
export function ParticipantTile(props: TileProps) {
  const voice = useVoice();
  const state = useState();
  const { t } = useLingui();
  const participant = useEnsureParticipant();
  const track = useTrackRefContext();
  const user = useUser(participant.identity);

  let videoRef: HTMLVideoElement | undefined;

  const [videoDims, setVideoDims] = createSignal<{
    height: number;
    width: number;
  }>({ height: 0, width: 0 });

  const isMuted = useIsMuted({
    participant,
    source: Track.Source.Microphone,
  });

  const isScreenShareAudioMuted = useIsMuted({
    participant,
    source: Track.Source.ScreenShareAudio,
  });

  const isRemoteScreenShareMuted = useIsMuted({
    participant,
    source: Track.Source.ScreenShare,
  });

  const isScreenShareAudioUserMuted = () =>
    !user().user!.self && state.voice.getScreenShareMuted(user().user!.id)
      ? "by-user"
      : isScreenShareAudioMuted() || false;

  const isVideoMuted = useIsMuted({
    participant,
    source: Track.Source.Camera,
  });

  const isVideo = () => !isVideoMuted();
  const isScreenShare = () => track.source === Track.Source.ScreenShare;
  const isSpeaking = useIsSpeaking(participant);

  // zz: tile colour follows the avatar, like Discord
  const tint = useAvatarTint(
    () => user().avatar,
    () => participant.identity,
  );

  // zz: Call mockup stage: the focused stream gets a stats chip next to
  // LIVE and a bar with who streams, the stream volume and full screen
  const stage = () => !!props.focus && isScreenShare() && !props.phone;
  const stats = useStreamStats(() => track.publication, stage);
  const viewers = useStreamViewers(voice.room, () => participant.identity);

  const streamMuted = () =>
    state.voice.getScreenShareMuted(participant.identity);
  const streamVolume = () =>
    Math.min(state.voice.getScreenShareVolume(participant.identity), 1);

  function setStreamVolume(percent: number) {
    if (percent > 0) {
      state.voice.setScreenShareVolume(participant.identity, percent / 100);
    }
    state.voice.setScreenShareMuted(participant.identity, percent === 0);
  }

  const getHeight = () => {
    if (!props.focus || videoDims().height == 0) return {};
    // Calculate the aspect ratio
    const ratio = videoDims().width / videoDims().height;

    return ratio > 1
      ? { height: `min(var(--vc-w) / ${ratio}, 100%)` }
      : { height: "100%" };
  };

  return (
    <Show when={!isScreenShare() || !isRemoteScreenShareMuted()}>
      <div
        class={
          (props.phone
            ? tile({
                speaking: !isScreenShare() && isSpeaking(),
                video: isVideo() || isScreenShare(),
                phone: props.phone,
              })
            : tile({
                speaking: !isScreenShare() && isSpeaking(),
                video: isVideo() || isScreenShare(),
                fullscreen: voice.layout() === "fullscreen",
                ...props,
              })) + (isScreenShare() ? " vc_tile group" : " vc_tile")
        }
        onClick={() => voice.toggleFocus(track)}
        use:floating={{
          // TODO: Conflicts with focusing, maybe only show if clicking name itself
          //   userCard: {
          //     user: user().user!,
          //     member: user().member,
          //   },
          contextMenu: () => (
            <UserContextMenu
              user={user().user!}
              member={user().member}
              inVoice={!isScreenShare()}
              isScreenshare={isScreenShare()}
            />
          ),
        }}
        style={{
          ...getHeight(),
          "background-color": isVideo() || isScreenShare() ? undefined : tint(),
        }}
      >
        <Show
          when={isVideo() || isScreenShare()}
          fallback={
            // zz: Call mockup tile: 52px avatar, name 8px below, centred
            // (MobileCall: 56px avatar, "(you)" after your own name)
            <AvatarOnly>
              <Avatar
                src={user().avatar}
                fallback={user().username}
                size={props.phone ? 56 : 52}
                interactive={false}
              />
              <TileName>
                <OverflowingText>
                  {user().username}
                  <Show when={props.phone && user().user?.self}>
                    {" "}
                    <span class={you}>{t`(you)`}</span>
                  </Show>
                </OverflowingText>
                <VoiceStatefulUserIcons
                  userId={participant.identity}
                  muted={isMuted()}
                  camera={isVideo()}
                />
              </TileName>
            </AvatarOnly>
          }
        >
          <VideoTrack
            style={{
              "grid-area": "1/1",
              "object-fit": "contain",
              width: "100%",
              height: "100%",
              overflow: "hidden",
            }}
            trackRef={track as TrackReference}
            manageSubscription={true}
            ref={videoRef}
            on:resize={() => {
              setVideoDims({
                height: videoRef?.videoHeight || 0,
                width: videoRef?.videoWidth || 0,
              });
            }}
          />
        </Show>
        <Show when={isScreenShare()}>
          <div
            class={
              badges + (voice.layout() === "fullscreen" ? " " + hoverOnly : "")
            }
          >
            <LiveBadge>LIVE</LiveBadge>
            <Show when={stage() && stats()}>
              <span class={chip}>{stats()}</span>
            </Show>
            <Show when={stage()}>
              <span
                class={chip + " " + viewerChip}
                aria-label={t`Viewers: ${viewers()}`}
              >
                <Symbol size={13}>visibility</Symbol>
                {viewers()}
              </span>
            </Show>
          </div>
        </Show>
        <Show when={stage()}>
          <div class={streamBar}>
            <Avatar
              size={28}
              src={user().avatar}
              fallback={user().username}
              interactive={false}
            />
            <span class={streamName}>{user().username}</span>
            <div class={streamActions}>
              <Show when={!user().user?.self}>
                <div class={volume} onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    class={volumeIcon}
                    aria-label={
                      streamMuted()
                        ? t`Unmute Screen Share`
                        : t`Mute Screen Share`
                    }
                    onClick={() =>
                      state.voice.setScreenShareMuted(
                        participant.identity,
                        !streamMuted(),
                      )
                    }
                  >
                    <Symbol size={18}>
                      {streamMuted() ? "volume_off" : "volume_up"}
                    </Symbol>
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    class={slider}
                    aria-label={t`Stream volume`}
                    value={streamMuted() ? 0 : streamVolume() * 100}
                    onInput={(e) => setStreamVolume(+e.currentTarget.value)}
                  />
                </div>
              </Show>
              <button
                type="button"
                class={barButton}
                aria-label={
                  voice.layout() === "fullscreen"
                    ? t`Exit full screen`
                    : t`Full screen`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  voice.toggleLayout("fullscreen");
                }}
              >
                <Symbol size={18}>
                  {voice.layout() === "fullscreen"
                    ? "fullscreen_exit"
                    : "fullscreen"}
                </Symbol>
              </button>
            </div>
          </div>
        </Show>
        <Show when={(isVideo() || isScreenShare()) && !stage()}>
          <Overlay showOnHover={isScreenShare() && !props.phone}>
            <OverlayInner>
              <OverflowingText>{user().username}</OverflowingText>
              <Row gap="md">
                {isScreenShare() ? (
                  <Show when={isScreenShareAudioUserMuted()}>
                    <Symbol
                      size={18}
                      color={
                        isScreenShareAudioUserMuted() === "by-user"
                          ? "var(--md-sys-color-error)"
                          : undefined
                      }
                    >
                      no_sound
                    </Symbol>
                  </Show>
                ) : (
                  <VoiceStatefulUserIcons
                    userId={participant.identity}
                    muted={isMuted()}
                    camera={isVideo()}
                  />
                )}
              </Row>
            </OverlayInner>
            {/* zz: MobileCall mockup: stream sound and full screen on the stage */}
            <Show when={props.phone === "stage"}>
              <div class={stageButtons}>
                <Show when={isScreenShare() && !user().user?.self}>
                  <button
                    type="button"
                    class={stageButton}
                    aria-label={t`Mute Screen Share`}
                    aria-pressed={state.voice.getScreenShareMuted(
                      user().user!.id,
                    )}
                    onClick={(e) => {
                      e.stopPropagation();
                      state.voice.setScreenShareMuted(
                        user().user!.id,
                        !state.voice.getScreenShareMuted(user().user!.id),
                      );
                    }}
                  >
                    <Symbol size={18}>
                      {state.voice.getScreenShareMuted(user().user!.id)
                        ? "volume_off"
                        : "volume_up"}
                    </Symbol>
                  </button>
                </Show>
                <button
                  type="button"
                  class={stageButton}
                  aria-label={t`Full screen`}
                  onClick={(e) => {
                    e.stopPropagation();
                    voice.toggleLayout("fullscreen");
                  }}
                >
                  <Symbol size={18}>
                    {voice.layout() === "fullscreen"
                      ? "fullscreen_exit"
                      : "fullscreen"}
                  </Symbol>
                </button>
              </div>
            </Show>
          </Overlay>
        </Show>
      </div>
    </Show>
  );
}

export const tile = cva({
  base: {
    display: "grid",
    // zz: tiles fade and grow in when someone joins (or starts a stream)
    animation: "callTileIn 0.32s cubic-bezier(0.2, 0.8, 0.2, 1) both",
    _motionReduce: { animation: "none" },
    aspectRatio: "16/9",
    transition: "all .3s ease, width 0s, height 0s",
    borderRadius: "12px",
    width: "var(--vc-tile-width)",
    maxWidth: "calc(var(--vc-h) * 16 / 9)",
    cursor: "pointer",

    color: "var(--md-sys-color-on-surface)",
    background: "var(--md-sys-color-surface-container-lowest)",

    overflow: "hidden",
    outlineWidth: "2px",
    outlineStyle: "solid",
    outlineOffset: "-2px",
    outlineColor: "transparent",
  },
  variants: {
    speaking: {
      true: {
        outlineColor: "var(--brand-presence-online)",
      },
    },
    focus: {
      true: {
        width: "auto",
        maxWidth: "none",
      },
    },
    video: {
      // zz: a video or stream tile gets its own frame, so letterboxing
      // does not melt into the #0e0f12 stage: #17181c, 1px #2a2d33
      // (the border is drawn over the video, which covers the tile)
      true: {
        background: "#17181c",
        "&::after": {
          content: '""',
          gridArea: "1/1",
          zIndex: 1,
          borderRadius: "inherit",
          boxShadow: "inset 0 0 0 1px #2a2d33",
          pointerEvents: "none",
        },
      },
      // zz: avatar and name scale with the tile (see AvatarOnly); only
      // without video, size containment would zero an auto-width video
      false: { containerType: "size" },
    },
    fullscreen: {
      true: {
        minWidth: "20%",
      },
    },
    // zz: MobileCall mockup (only passed on a phone, so the media query
    // just lets these win over the base sizes)
    phone: {
      tile: {
        _phone: {
          width: "100%",
          maxWidth: "none",
          height: "132px",
          aspectRatio: "auto",
          borderRadius: "14px",
        },
      },
      stage: {
        _phone: {
          width: "100%",
          maxWidth: "none",
          height: "100%",
          aspectRatio: "auto",
          borderRadius: 0,
        },
      },
    },
  },
  compoundVariants: [
    {
      video: [false],
      focus: [true],
      css: {
        height: "100%",
        maxHeight: "calc(var(--vc-w) * 9 / 16)",
      },
    },
    {
      video: [true],
      focus: [true],
      css: {
        aspectRatio: "auto",
      },
    },
  ],
});

const AvatarOnly = styled("div", {
  base: {
    gridArea: "1/1",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 0,
    padding: "0 10px",
    overflow: "hidden",
    // zz: Call mockups keep the avatar at ~40% of the tile height (52px
    // in a 128px tile); big tiles (one person, a DM call) grow it to match
    "& > svg": {
      width: "clamp(52px, 38cqh, 128px) !important",
      height: "clamp(52px, 38cqh, 128px) !important",
    },
    gap: "clamp(8px, 4cqh, 14px)",
    fontSize: "clamp(13px, 6cqh, 18px)",
    _phone: {
      "& > svg": { width: "56px !important", height: "56px !important" },
      gap: "8px",
    },
  },
});

const TileName = styled("div", {
  base: {
    display: "flex",
    alignItems: "center",
    gap: "5px",
    maxWidth: "100%",
    fontSize: "inherit",
    fontWeight: 600,
    // MobileCall mockup: 14px name, 14px mute icon
    _phone: {
      fontSize: "14px",
      "& .material-symbols-outlined": { fontSize: "14px !important" },
    },
  },
});

const you = css({
  fontWeight: 400,
  color: "var(--md-sys-color-outline)",
});

const stageButtons = css({
  marginLeft: "auto",
  flexShrink: 0,
  display: "flex",
  gap: "8px",
});

/**
 * zz: MobileCall mockup: 40px, radius 10, rgba(35,37,43,0.9), 18px icon
 */
const stageButton = css({
  width: "40px",
  height: "40px",
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "10px",
  cursor: "pointer",
  color: "var(--md-sys-color-on-surface)",
  background: "rgba(35, 37, 43, 0.9)",
});

const Overlay = styled("div", {
  base: {
    minWidth: 0,
    gridArea: "1/1",

    padding: "10px",

    opacity: 1,
    display: "flex",
    alignItems: "end",
    flexDirection: "row",

    transition: "var(--transitions-fast) all",
    transitionTimingFunction: "ease",
    // MobileCall mockup: 8px between the name and the stage buttons
    _phone: { gap: "8px" },
  },
  variants: {
    showOnHover: {
      true: {
        opacity: 0,

        _groupHover: {
          opacity: 1,
        },
      },
      false: {
        opacity: 1,
      },
    },
  },
  defaultVariants: {
    showOnHover: false,
  },
});

const badges = css({
  gridArea: "1/1",
  alignSelf: "start",
  justifySelf: "start",
  zIndex: 1,
  display: "flex",
  alignItems: "center",
  gap: "8px",
  // Call mockup: 14px in; MobileCall: 10px
  margin: "14px",
  pointerEvents: "none",
  _phone: { margin: "10px" },
});

/**
 * Call mockup: 12px, 4px 8px, radius 6, rgba(11,12,14,0.72)
 */
const chip = css({
  padding: "4px 8px",
  borderRadius: "6px",
  fontSize: "12px",
  whiteSpace: "nowrap",
  color: "#ecedef",
  background: "rgba(11, 12, 14, 0.72)",
});

/** Call mockup: eye icon and the number, gap 5 */
const viewerChip = css({
  display: "flex",
  alignItems: "center",
  gap: "5px",
});

/**
 * zz: with the stream full screen, LIVE and the chips show only under the
 * pointer, like the bottom bar
 */
const hoverOnly = css({
  opacity: 0,
  transition: "opacity var(--transitions-fast)",
  _groupHover: { opacity: 1 },
});

/**
 * Call mockup: a bottom bar on a gradient, 40px 14px 14px, gap 10;
 * shown while the pointer is over the stream
 */
const streamBar = css({
  gridArea: "1/1",
  alignSelf: "end",
  zIndex: 1,
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "40px 14px 14px",
  borderRadius: "0 0 12px 12px",
  color: "#ecedef",
  background: "linear-gradient(transparent, rgba(11, 12, 14, 0.85))",
  opacity: 0,
  transition: "opacity var(--transitions-fast)",
  _groupHover: { opacity: 1 },
  "&:focus-within": { opacity: 1 },
});

const streamName = css({
  minWidth: 0,
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  fontSize: "14px",
  fontWeight: 600,
});

const streamActions = css({
  marginLeft: "auto",
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: "8px",
});

const volume = css({
  display: "flex",
  alignItems: "center",
  gap: "6px",
  marginRight: "4px",
  color: "#c9ccd2",
  cursor: "default",
});

const volumeIcon = css({
  display: "grid",
  placeItems: "center",
  padding: "2px",
  border: 0,
  cursor: "pointer",
  color: "inherit",
  background: "transparent",
  "&:hover": { color: "#ecedef" },
});

/**
 * Call mockup: 110px, accent colour
 */
const slider = css({
  width: "110px",
  cursor: "pointer",
  accentColor: "var(--md-sys-color-primary)",
});

/**
 * Call mockup: 36px, radius 8, rgba(35,37,43,0.9)
 */
const barButton = css({
  width: "36px",
  height: "36px",
  display: "grid",
  placeItems: "center",
  border: 0,
  borderRadius: "8px",
  cursor: "pointer",
  color: "#ecedef",
  background: "rgba(35, 37, 43, 0.9)",
  "&:hover": { background: "#2a2d33" },
});

const LiveBadge = styled("span", {
  base: {
    // Call mockup: 3px 7px, radius 5, 11px
    padding: "3px 7px",
    borderRadius: "5px",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.04em",
    color: "#fff",
    background: "#e5484d",
    // MobileCall mockup: 10px text, 3px 6px, radius 4
    _phone: {
      padding: "3px 6px",
      borderRadius: "4px",
      fontSize: "10px",
    },
  },
});

const OverlayInner = styled("div", {
  base: {
    minWidth: 0,
    // zz: name on a dark pill so it reads on any video
    gap: "6px",
    padding: "4px 8px",
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: 600,
    background: "rgba(11, 12, 14, 0.72)",

    display: "flex",
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",

    maxWidth: "100%",
  },
});
