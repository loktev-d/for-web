import { Accessor, createSignal, onCleanup } from "solid-js";

import { TrackPublication } from "livekit-client";

const CODECS: Record<string, string> = {
  h264: "H.264",
  h265: "H.265",
  vp8: "VP8",
  vp9: "VP9",
  av1: "AV1",
};

/**
 * zz: Call mockup stream chip, "1080p · 60 FPS · H.264": what actually
 * arrives (or, for your own stream, the best layer that goes out), read
 * from WebRTC stats every two seconds while `enabled` is true.
 *
 * Only layers that carry frames count: LiveKit pauses simulcast layers
 * nobody watches, and their stats lose the frame rate, then the size. With
 * nothing flowing, fall back to the track's own settings (for your own
 * stream: what is captured)
 */
export function useStreamStats(
  publication: Accessor<TrackPublication | undefined>,
  enabled: Accessor<boolean>,
) {
  const [label, setLabel] = createSignal<string>();

  // a slow answer for a track we no longer show must not win over a newer one
  let request = 0;

  async function poll() {
    const id = ++request;
    const current = publication()?.track;
    if (!enabled() || !current) return setLabel(undefined);

    const report = await current.getRTCStatsReport().catch(() => undefined);
    if (id !== request || current !== publication()?.track) return;

    let height: number | undefined;
    let fps: number | undefined;
    let mime: string | undefined;

    report?.forEach((stat) => {
      if (
        (stat.type === "inbound-rtp" || stat.type === "outbound-rtp") &&
        stat.kind === "video" &&
        stat.frameHeight &&
        stat.framesPerSecond &&
        stat.frameHeight >= (height ?? 0)
      ) {
        height = stat.frameHeight;
        fps = stat.framesPerSecond;
        mime = stat.codecId && report.get(stat.codecId)?.mimeType;
      }
    });

    if (!height && current.mediaStreamTrack) {
      const settings = current.mediaStreamTrack.getSettings();
      height = settings.height;
      fps = settings.frameRate;
    }

    if (!height) return setLabel(undefined);

    const parts = [`${height}p`];
    if (fps) parts.push(`${Math.round(fps)} FPS`);

    const codec = (mime ?? publication()?.mimeType)
      ?.split("/")[1]
      ?.toLowerCase();
    if (codec) parts.push(CODECS[codec] ?? codec.toUpperCase());

    setLabel(parts.join(" · "));
  }

  poll();
  const timer = setInterval(poll, 2000);
  onCleanup(() => clearInterval(timer));

  return label;
}
