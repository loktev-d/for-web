import { createSignal, onCleanup } from "solid-js";

import { type Participant, ParticipantEvent } from "livekit-client";

// A viewer can unsubscribe while the stream is still live. LiveKit also
// emits TrackUnsubscribed before removing the publication on stream end.
export function useScreenShare(participant: Participant) {
  const [live, setLive] = createSignal(participant.isScreenShareEnabled);
  const update = () => setLive(participant.isScreenShareEnabled);
  const events = participant.isLocal
    ? ([
        ParticipantEvent.LocalTrackPublished,
        ParticipantEvent.LocalTrackUnpublished,
      ] as const)
    : ([
        ParticipantEvent.TrackPublished,
        ParticipantEvent.TrackUnpublished,
      ] as const);

  for (const event of events) participant.on(event, update);
  onCleanup(() => {
    for (const event of events) participant.off(event, update);
  });
  return live;
}
