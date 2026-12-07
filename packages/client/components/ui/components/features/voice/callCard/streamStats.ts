import { Accessor, createSignal, onCleanup } from "solid-js";

import { Track } from "livekit-client";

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
 * from WebRTC stats every two seconds while `enabled` is true
 */
export function useStreamStats(
  track: Accessor<Track | undefined>,
  enabled: Accessor<boolean>,
) {
  const [label, setLabel] = createSignal<string>();

  async function poll() {
    const current = track();
    if (!enabled() || !current) return setLabel(undefined);

    const report = await current.getRTCStatsReport().catch(() => undefined);
    if (!report) return setLabel(undefined);

    let best: Record<string, number | string | undefined> | undefined;
    report.forEach((stat) => {
      if (
        (stat.type === "inbound-rtp" || stat.type === "outbound-rtp") &&
        stat.kind === "video" &&
        (stat.frameHeight ?? 0) >= ((best?.frameHeight as number) ?? 0)
      ) {
        best = stat;
      }
    });

    if (!best?.frameHeight) return setLabel(undefined);

    const parts = [`${best.frameHeight}p`];
    if (typeof best.framesPerSecond === "number") {
      parts.push(`${Math.round(best.framesPerSecond)} FPS`);
    }

    const codec = best.codecId && report.get(best.codecId as string);
    const mime = codec?.mimeType?.split("/")[1]?.toLowerCase();
    if (mime) parts.push(CODECS[mime] ?? mime.toUpperCase());

    setLabel(parts.join(" · "));
  }

  poll();
  const timer = setInterval(poll, 2000);
  onCleanup(() => clearInterval(timer));

  return label;
}
