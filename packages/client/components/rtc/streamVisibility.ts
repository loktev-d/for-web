import type { Track } from "livekit-client";

type Measure = (rects: number[][]) => Promise<number[] | null>;
type Video = HTMLMediaElement;
type State = { belowSince?: number; coveredSince?: number; excluded: boolean };

// Measure the picture, excluding the black bars around object-fit: contain.
// Both the call grid and the mini player use a full-size video in a fixed box.
function picture(video: Video, paused: boolean) {
  const box = paused ? video.parentElement : video;
  if (!box || !video.isConnected) return;
  let { x, y, width, height } = box.getBoundingClientRect();
  if (!width || !height) return;
  const { videoWidth, videoHeight } = video as HTMLVideoElement;
  if (videoWidth && videoHeight) {
    const scale = Math.min(width / videoWidth, height / videoHeight);
    x += (width - videoWidth * scale) / 2;
    y += (height - videoHeight * scale) / 2;
    width = videoWidth * scale;
    height = videoHeight * scale;
  }
  return [x, y, x + width, y + height].map((n) =>
    Math.round(n * window.devicePixelRatio),
  );
}

export function monitorStreams(measure: Measure, changed: () => void) {
  const tracks = new Map<Track, State>();
  const hidden = new Map<Video, string>();
  let timer: ReturnType<typeof setInterval> | undefined;
  let busy = false;

  function restore(video: Video) {
    const display = hidden.get(video);
    if (display === undefined) return;
    video.style.display = display;
    hidden.delete(video);
  }

  async function sample() {
    if (busy) return;
    busy = true;
    try {
      const entries = [...tracks].map(([track, state]) => ({
        track,
        state,
        videos: [...track.attachedElements],
      }));
      const rects: number[][] = [];
      const indices = new Map<Video, number>();
      for (const { videos } of entries) {
        for (const video of videos) {
          if (video === document.pictureInPictureElement) continue;
          const rect = picture(video, hidden.has(video));
          if (rect) indices.set(video, rects.push(rect) - 1);
        }
      }
      const result = rects.length
        ? await measure(rects).catch(() => null)
        : null;
      const now = performance.now();
      const keepHidden = new Set<Video>();
      for (const { track, state, videos } of entries) {
        if (tracks.get(track) !== state) continue;
        // A second view or native PiP keeps this stream active.
        const ratios = videos
          .map((video) => {
            if (video === document.pictureInPictureElement) return 1;
            const i = indices.get(video);
            return i === undefined ? undefined : result?.[i];
          })
          .filter((v): v is number => v !== undefined);
        const ratio = ratios.length ? Math.max(...ratios) : 1;
        state.belowSince = ratio < 0.2 ? (state.belowSince ?? now) : undefined;
        state.coveredSince =
          ratio === 0 ? (state.coveredSince ?? now) : undefined;
        const excluded =
          state.belowSince !== undefined && now - state.belowSince >= 2000;
        if (state.excluded !== excluded) {
          state.excluded = excluded;
          changed();
        }
        // Let LiveKit's adaptive stream pause video without overriding its
        // subscription settings or muting the separate audio track.
        if (
          state.coveredSince !== undefined &&
          now - state.coveredSince >= 2000
        ) {
          for (const video of videos) {
            if (!indices.has(video) || !track.attachedElements.includes(video))
              continue;
            if (!hidden.has(video)) hidden.set(video, video.style.display);
            video.style.display = "none";
            keepHidden.add(video);
          }
        }
      }
      for (const video of hidden.keys())
        if (!keepHidden.has(video)) restore(video);
    } finally {
      busy = false;
    }
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
    tracks.clear();
    for (const video of hidden.keys()) restore(video);
  }

  return {
    add(track: Track) {
      tracks.set(track, { excluded: false });
      timer ??= setInterval(sample, 500);
    },
    remove(track: Track) {
      tracks.delete(track);
      for (const video of track.attachedElements) restore(video);
      if (!tracks.size) stop();
    },
    excluded: (track?: Track) => track && tracks.get(track)?.excluded,
    stop,
  };
}
