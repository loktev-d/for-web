import { EventEmitter } from "node:events";
import { createRoot } from "solid-js";
import { expect, test } from "vitest";

import { type Participant, ParticipantEvent } from "livekit-client";

import { useScreenShare } from "./useScreenShare";

test.each([false, true])("LIVE follows publications (local=%s)", (isLocal) => {
  const participant = Object.assign(new EventEmitter(), {
    isLocal,
    isScreenShareEnabled: true,
  });
  const published = isLocal
    ? ParticipantEvent.LocalTrackPublished
    : ParticipantEvent.TrackPublished;
  const unpublished = isLocal
    ? ParticipantEvent.LocalTrackUnpublished
    : ParticipantEvent.TrackUnpublished;

  createRoot((dispose) => {
    const live = useScreenShare(participant as unknown as Participant);
    expect(live()).toBe(true);
    if (!isLocal) {
      participant.emit(ParticipantEvent.TrackUnsubscribed);
      expect(live()).toBe(true);
    }

    participant.isScreenShareEnabled = false;
    participant.emit(unpublished);
    expect(live()).toBe(false);

    participant.isScreenShareEnabled = true;
    participant.emit(published);
    expect(live()).toBe(true);
    dispose();
    expect(participant.eventNames()).toEqual([]);
  });
});
