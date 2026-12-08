import { For, Show, splitProps } from "solid-js";
import {
  TrackLoop,
  useEnsureParticipant,
  useIsMuted,
  useIsSpeaking,
  useTracks,
} from "solid-livekit-components";

import { Channel, VoiceParticipant } from "@stoat/lib";
import { Track, isLocalParticipant } from "livekit-client";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { UserContextMenu } from "@revolt/app";
import { useDevice } from "@revolt/common";
import { useUser } from "@revolt/markdown/users";
import { InRoom, useVoice } from "@revolt/rtc";

import { Avatar, Ripple, typography } from "../../design";
import { Row } from "../../layout";

import { VoiceStatefulUserIcons } from "./VoiceStatefulUserIcons";

/**
 * Render a preview of users (or the active participants) for a given channel
 *
 * Designed for the server sidebar to be below channels
 */
export function VoiceChannelPreview(props: { channel: Channel }) {
  return (
    <InRoom
      channelId={props.channel.id}
      fallback={<VariantPreview channel={props.channel} />}
    >
      <VariantLive />
    </InRoom>
  );
}

/**
 * Use API as the source of truth
 */
function VariantLive() {
  const tracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }],
    { onlySubscribed: false },
  );

  return (
    <Base>
      <TrackLoop tracks={tracks}>{() => <ParticipantLive />}</TrackLoop>
    </Base>
  );
}

/**
 * Use LiveKit as the source of truth
 */
function VariantPreview(props: { channel: Channel }) {
  return (
    <Show when={props.channel.voiceParticipants.size}>
      <Base>
        <For each={[...props.channel.voiceParticipants.values()]}>
          {(participant) => <ParticipantPreview participant={participant} />}
        </For>
      </Base>
    </Show>
  );
}

/**
 * Live variant of participant
 */
function ParticipantLive() {
  const participant = useEnsureParticipant();

  const isMuted = useIsMuted({
    participant,
    source: Track.Source.Microphone,
  });

  const isSpeaking = useIsSpeaking(participant);

  // zz: show camera / LIVE in the sidebar for the room we are in too
  const cameraOff = useIsMuted({ participant, source: Track.Source.Camera });
  const screenOff = useIsMuted({
    participant,
    source: Track.Source.ScreenShare,
  });

  // zz: LiveKit cannot tell who turned call audio off; our API fork keeps
  // it in the voice state (is_receiving), our own comes straight from here
  const voice = useVoice();
  const voiceState = () =>
    voice.channel()?.voiceParticipants.get(participant.identity);
  const deafened = () =>
    isLocalParticipant(participant)
      ? voice.deafen()
      : voiceState()?.isReceiving() === false;

  return (
    <CommonUser
      userId={participant.identity}
      speaking={isSpeaking()}
      muted={isMuted()}
      deafened={deafened()}
      camera={!cameraOff()}
      screenshare={!screenOff() || !!voiceState()?.isScreensharing()}
      isLive
    />
  );
}

/**
 * Preview variant of participant
 */
function ParticipantPreview(props: { participant: VoiceParticipant }) {
  return (
    <CommonUser
      userId={props.participant.userId}
      speaking={false}
      muted={!props.participant.isPublishing()}
      deafened={!props.participant.isReceiving()}
      camera={props.participant.isCamera()}
      screenshare={props.participant.isScreensharing()}
    />
  );
}

/**
 * Component used for both variants
 */
function CommonUser(props: {
  userId: string;
  speaking: boolean;
  muted: boolean;
  deafened: boolean;
  camera: boolean;
  screenshare: boolean;
  isLive?: boolean;
}) {
  const [iconProps, rest] = splitProps(props, [
    "muted",
    "deafened",
    "camera",
    "screenshare",
  ]);

  const user = useUser(() => rest.userId);
  const { layout } = useDevice();

  return (
    <div
      class={previewUser({ speaking: rest.speaking })}
      use:floating={{
        userCard: {
          user: user().user!,
          member: user().member,
        },
        contextMenu: () => (
          <UserContextMenu
            user={user().user!}
            member={user().member}
            inVoice={rest.isLive}
          />
        ),
      }}
    >
      <Ripple />
      {/* zz: MobileChannels mockup: 24px avatars on phones */}
      <Avatar
        size={layout() === "phone" ? 24 : 22}
        src={user().avatar}
        fallback={user().username}
      />{" "}
      <PreviewUsername>{user().username}</PreviewUsername>
      <Row gap="sm">
        <VoiceStatefulUserIcons {...iconProps} userId={rest.userId} />
      </Row>
    </div>
  );
}

const Base = styled("div", {
  base: {
    minWidth: 0,
    display: "flex",
    flexDirection: "column",

    gap: "2px",
    marginBlock: "2px",
    marginInlineStart: "30px",
    marginInlineEnd: "var(--gap-md)",

    color: "var(--md-sys-color-on-surface-variant)",

    borderRadius: "var(--borderRadius-md)",

    // zz: MobileChannels mockup: 28px indent, rows 2px apart
    _phone: {
      marginBlock: "2px 0",
      marginInlineStart: "28px",
      marginInlineEnd: 0,
    },
  },
});

const previewUser = cva({
  base: {
    height: "30px",
    paddingInline: "8px",
    position: "relative", // ... <Ripple />
    display: "flex",
    gap: "var(--gap-md)",
    alignItems: "center",
    borderRadius: "var(--borderRadius-sm)",
    cursor: "pointer",

    "&:hover": {
      background: "var(--md-sys-color-surface-container)",
      color: "var(--md-sys-color-on-surface)",
    },

    // zz: MobileChannels mockup: 36px rows, 10px padding and gap, 15px
    _phone: {
      height: "36px",
      paddingInline: "10px",
      gap: "10px",
      fontSize: "15px",
    },

    "& > svg:first-of-type": {
      borderRadius: "var(--borderRadius-circle)",
      transition: "box-shadow var(--transitions-fast)",
    },
  },
  variants: {
    // zz: green ring while talking, as in the call tiles
    speaking: {
      true: {
        color: "var(--md-sys-color-on-surface)",

        "& > svg:first-of-type": {
          boxShadow:
            "0 0 0 2px var(--md-sys-color-surface-container-low), 0 0 0 4px var(--brand-presence-online)",
        },
      },
    },
  },
});

const PreviewUsername = styled("span", {
  base: {
    ...typography.raw(),

    flexGrow: 1,
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
  },
});
