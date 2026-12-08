import { JSX, createEffect, createSignal, onCleanup } from "solid-js";

import {
  RemoteTrackPublication,
  Track,
  TrackEvent,
  TrackPublication,
} from "livekit-client";
import { TrackReference } from "solid-livekit-components";

interface Entry {
  element: HTMLVideoElement;
  track: Track;
  /** boxes that want to show this video, the last one does */
  owners: HTMLElement[];
  release?: ReturnType<typeof setTimeout>;
}

const shared = new Map<string, Entry>();

/** how long a video nobody shows stays attached, to bridge a remount */
const KEEP_MS = 2000;

function acquire(track: Track, box: HTMLElement): Entry {
  const key = track.sid ?? track.mediaStreamTrack.id;
  let entry = shared.get(key);

  if (entry && entry.track !== track) {
    entry.track.detach(entry.element);
    shared.delete(key);
    entry = undefined;
  }

  if (!entry) {
    const element = document.createElement("video");
    element.muted = true;
    element.playsInline = true;
    element.autoplay = true;
    track.attach(element);
    entry = { element, track, owners: [] };
    shared.set(key, entry);
  }

  clearTimeout(entry.release);
  entry.owners.push(box);
  box.appendChild(entry.element);
  entry.element.play().catch(() => {});

  return entry;
}

function release(entry: Entry, box: HTMLElement) {
  entry.owners = entry.owners.filter((owner) => owner !== box);

  const next = entry.owners[entry.owners.length - 1];
  if (next) {
    next.appendChild(entry.element);
    entry.element.play().catch(() => {});
    return;
  }

  entry.release = setTimeout(() => {
    entry.track.detach(entry.element);
    entry.element.remove();
    const key = entry.track.sid ?? entry.track.mediaStreamTrack.id;
    if (shared.get(key) === entry) shared.delete(key);
  }, KEEP_MS);
}

/**
 * zz: a video tile that keeps showing the picture when it moves.
 *
 * Clicking a stream in the grid mounts a new tile for the stage; with a new
 * <video> it stayed empty until the next frame arrived (about a second on a
 * quiet screen, and every switch). Here every track has one <video> that
 * moves into whichever tile shows it, still holding its last frame. LiveKit
 * keeps watching that same element, so adaptive stream sees no gap either.
 */
export function SharedVideoTrack(props: {
  trackRef: TrackReference;
  style?: JSX.CSSProperties;
  ref?: (element: HTMLVideoElement) => void;
  onResize?: (element: HTMLVideoElement) => void;
}) {
  let box!: HTMLDivElement;

  // autoSubscribe is off: ask for the track while it is shown
  createEffect(() => {
    const publication = props.trackRef.publication;
    if (
      publication instanceof RemoteTrackPublication &&
      !publication.isSubscribed
    ) {
      publication.setSubscribed(true);
    }
  });

  // the track arrives (and may go) after the publication: follow it
  const [track, setTrack] = createSignal<Track>();
  createEffect(() => {
    const publication: TrackPublication | undefined =
      props.trackRef.publication;
    setTrack(publication?.track);
    if (!publication) return;

    const update = () => setTrack(publication.track);
    publication.on(TrackEvent.Subscribed, update);
    publication.on(TrackEvent.Unsubscribed, update);
    onCleanup(() => {
      publication.off(TrackEvent.Subscribed, update);
      publication.off(TrackEvent.Unsubscribed, update);
    });
  });

  createEffect(() => {
    const current = track();
    if (!current) return;

    const entry = acquire(current, box);
    const element = entry.element;

    Object.assign(element.style, {
      width: "100%",
      height: "100%",
      display: "block",
      "object-fit": "contain",
    });

    const onResize = () => props.onResize?.(element);
    element.addEventListener("resize", onResize);
    props.ref?.(element);
    // it may already know its size
    if (element.videoWidth) onResize();

    onCleanup(() => {
      element.removeEventListener("resize", onResize);
      release(entry, box);
    });
  });

  return <div ref={box} style={props.style} />;
}
