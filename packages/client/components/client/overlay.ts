import { createEffect, createSignal, onCleanup } from "solid-js";

import { useLingui } from "@lingui/solid/macro";
import { RoomEvent, Track } from "livekit-client";

import { useClient } from "@revolt/client";
import { useModals } from "@revolt/modal";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";

/**
 * zz: who is in our call, for the Stoyak in-game overlay
 * (for-desktop src/native/overlay, Stoyak 0.3.0 and newer)
 */
export interface OverlayState {
  channel: string;
  server?: string;
  members: {
    id: string;
    name: string;
    avatar?: string;
    speaking?: boolean;
    muted?: boolean;
    deafened?: boolean;
    streaming?: boolean;
    self?: boolean;
  }[];
  muted: boolean;
  deafened: boolean;
  labels: Record<string, string>;
}

// LiveKit events after which the list may look different
const ROOM_EVENTS = [
  RoomEvent.ParticipantConnected,
  RoomEvent.ParticipantDisconnected,
  RoomEvent.ActiveSpeakersChanged,
  RoomEvent.TrackMuted,
  RoomEvent.TrackUnmuted,
  RoomEvent.TrackPublished,
  RoomEvent.TrackUnpublished,
  RoomEvent.LocalTrackPublished,
  RoomEvent.LocalTrackUnpublished,
] as const;

/**
 * Send the call to Stoyak's overlay and take its buttons
 */
export function useOverlayReporter() {
  const native = window.native?.overlay;
  if (!native) return;

  const { t } = useLingui();
  const voice = useVoice();
  const client = useClient();
  const state = useState();
  const { openModal } = useModals();

  // bumped by LiveKit events, which are not reactive
  const [tick, setTick] = createSignal(0);
  createEffect(() => {
    const room = voice.room();
    if (!room) return;
    const bump = () => setTick((n) => n + 1);
    for (const event of ROOM_EVENTS) room.on(event, bump);
    bump();
    onCleanup(() => {
      for (const event of ROOM_EVENTS) room.off(event, bump);
    });
  });

  let sent = "null";
  createEffect(() => {
    tick();
    const room = voice.room();
    const channel = voice.channel();

    let next: OverlayState | null = null;
    if (
      room &&
      channel &&
      ["CONNECTED", "RECONNECTING"].includes(voice.state())
    ) {
      const server = channel.server;
      const participants = [
        room.localParticipant,
        ...room.remoteParticipants.values(),
      ];

      next = {
        channel: channel.name ?? "",
        server: server?.name,
        muted: !voice.microphone(),
        deafened: voice.deafen(),
        labels: {
          mute: t`Turn off microphone`,
          unmute: t`Unmute`,
          deafen: t`Turn off sound`,
          undeafen: t`Undeafen`,
          leave: t`Disconnect`,
          settings: t`Overlay settings`,
          you: t`you`,
          or: t`or`,
          back: t`to get back to the game`,
          mutedSelf: t`Your microphone is off`,
          deafenedSelf: t`Your sound is off`,
          look: t`Overlay look`,
          people: t`Members`,
          peopleAll: t`Everyone`,
          peopleSpeaking: t`Only talking`,
          names: t`Names`,
          namesAlways: t`Always`,
          namesSpeaking: t`When talking`,
          namesNever: t`Never`,
          avatars: t`Avatars`,
          sizeLarge: t`Large`,
          sizeSmall: t`Small`,
          opacity: t`Opacity`,
          allSettings: t`All overlay settings`,
        },
        members: participants.map((participant) => {
          const id = participant.identity;
          const user = client().users.get(id);
          const member = server
            ? client().serverMembers.getByKey({ server: server.id, user: id })
            : undefined;
          const local = participant === room.localParticipant;
          const voiceState = channel.voiceParticipants.get(id);
          const microphone = participant.getTrackPublication(
            Track.Source.Microphone,
          );

          return {
            id,
            name: member?.nickname ?? user?.displayName ?? user?.username ?? id,
            // still pictures: a GIF over a game costs frames
            avatar: member?.avatarURL ?? user?.avatarURL,
            speaking: participant.isSpeaking,
            muted:
              (local
                ? !voice.microphone()
                : !microphone || microphone.isMuted) ||
              (!local && !!state.voice.getUserMuted(id)),
            deafened: local
              ? voice.deafen()
              : voiceState?.isReceiving() === false,
            streaming:
              !!participant.getTrackPublication(Track.Source.ScreenShare) ||
              !!voiceState?.isScreensharing(),
            self: local,
          };
        }),
      };
    }

    const json = JSON.stringify(next);
    if (json === sent) return;
    sent = json;
    native.update(next);
  });

  onCleanup(() => native.update(null));

  native.onAction((action) => {
    if (action === "mute") void voice.toggleMute();
    else if (action === "deafen") void voice.toggleDeafen();
    else if (action === "leave") voice.disconnect();
    else if (action === "settings")
      openModal({
        type: "settings",
        config: "user",
        context: { page: "overlay" },
      });
  });
}
