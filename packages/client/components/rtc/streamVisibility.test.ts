import type { Track } from "livekit-client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { monitorStreams } from "./streamVisibility";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", { devicePixelRatio: 2 });
  vi.stubGlobal("document", { pictureInPictureElement: null });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function player() {
  const box = {
    getBoundingClientRect: () => ({ x: 10, y: 20, width: 200, height: 200 }),
  };
  const video = {
    ...box,
    parentElement: box,
    videoWidth: 200,
    videoHeight: 100,
    isConnected: true,
    style: { display: "block" },
  };
  return { video, track: { attachedElements: [video] } as unknown as Track };
}

test("short switches and exactly 20% stay counted; partial cover never pauses", async () => {
  const { video, track } = player();
  const measure = vi.fn(async () => [0]);
  const changed = vi.fn();
  const m = monitorStreams(measure, changed);
  m.add(track);
  await vi.advanceTimersByTimeAsync(2000);
  expect(measure).toHaveBeenCalledWith([[20, 140, 420, 340]]);
  measure.mockResolvedValue([0.2]);
  await vi.advanceTimersByTimeAsync(3000);
  expect(changed).not.toHaveBeenCalled();
  measure.mockResolvedValue([0.19]);
  await vi.advanceTimersByTimeAsync(2500);
  expect(m.excluded(track)).toBe(true);
  expect(video.style.display).toBe("block");
  expect(changed).toHaveBeenCalledTimes(1);
  m.stop();
});

test("independent streams, PiP, measurement failure and cleanup", async () => {
  const a = player(),
    b = player();
  const measure = vi.fn(async () => [0, 1]);
  const m = monitorStreams(measure, vi.fn());
  m.add(a.track);
  m.add(b.track);
  await vi.advanceTimersByTimeAsync(3000);
  expect(a.video.style.display).toBe("none");
  expect(m.excluded(a.track)).toBe(true);
  expect(m.excluded(b.track)).toBe(false);
  measure.mockRejectedValueOnce(new Error("helper unavailable"));
  await vi.advanceTimersByTimeAsync(500);
  expect(a.video.style.display).toBe("block");
  expect(m.excluded(a.track)).toBe(false);
  vi.stubGlobal("document", { pictureInPictureElement: a.video });
  await vi.advanceTimersByTimeAsync(3000);
  expect(m.excluded(a.track)).toBe(false);
  expect(b.video.style.display).toBe("none");
  m.remove(b.track);
  expect(b.video.style.display).toBe("block");
  m.stop();
  expect(vi.getTimerCount()).toBe(0);
});

test("a late response cannot hide a player after disconnect", async () => {
  const { track, video } = player();
  let resolve!: (value: number[]) => void;
  const measure = vi.fn(async () => [0]);
  const m = monitorStreams(measure, vi.fn());
  m.add(track);
  await vi.advanceTimersByTimeAsync(2000);
  measure.mockImplementationOnce(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  await vi.advanceTimersByTimeAsync(500);
  m.stop();
  resolve([0]);
  await vi.advanceTimersByTimeAsync(1);
  expect(video.style.display).toBe("block");
});
