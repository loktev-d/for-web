import {
  Accessor,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
} from "solid-js";

import { Room, RoomEvent } from "livekit-client";

const EVENTS = [
  RoomEvent.ParticipantAttributesChanged,
  RoomEvent.ParticipantConnected,
  RoomEvent.ParticipantDisconnected,
] as const;

/**
 * zz: Call mockup viewer count: how many call members watch `streamer`'s
 * screen share, from the participant attribute `zz.watching` (ids of the
 * streams one receives) that our API fork sets for each viewer.
 *
 * Clients without it (the official ones, our Android app) never count
 */
export function useStreamViewers(
  room: Accessor<Room | undefined>,
  streamer: Accessor<string>,
) {
  const [version, setVersion] = createSignal(0);

  createEffect(() => {
    const current = room();
    if (!current) return;

    const bump = () => setVersion((v) => v + 1);
    for (const event of EVENTS) current.on(event, bump);
    onCleanup(() => {
      for (const event of EVENTS) current.off(event, bump);
    });
  });

  const count = createMemo(() => {
    version();
    const current = room();
    if (!current) return 0;

    const id = streamer();
    return [
      current.localParticipant,
      ...current.remoteParticipants.values(),
    ].filter(
      (p) =>
        p.identity !== id &&
        (p.attributes["zz.watching"] ?? "").split(",").includes(id),
    ).length;
  });

  return count;
}
