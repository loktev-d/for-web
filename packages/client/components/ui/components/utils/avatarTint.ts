import { Accessor, createEffect, createSignal, on } from "solid-js";

/**
 * zz: muted dominant colour of an avatar, used as the background of voice
 * tiles and of profile banners when there is no banner (Discord does the same)
 *
 * The image is shrunk to 16×16 on a canvas and averaged, weighting colourful
 * pixels more so a grey background does not win. The hue is kept and the
 * colour is pushed dark and calm so white text stays readable.
 * Results are cached by URL for the whole session.
 */
const cache = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null>>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  switch (max) {
    case r:
      h = (g - b) / d + (g < b ? 6 : 0);
      break;
    case g:
      h = (b - r) / d + 2;
      break;
    default:
      h = (r - g) / d + 4;
  }
  return [h * 60, s, l];
}

/**
 * Turn any colour into the calm tile tone: same hue, low saturation, dark
 */
export function muteColour(h: number, s: number): string {
  const sat = Math.min(s * 0.5, 0.32);
  return `hsl(${Math.round(h)} ${Math.round(sat * 100)}% 22%)`;
}

/**
 * Stable fallback tone from an id, for avatars we cannot read
 * (cross-origin images without CORS headers)
 */
export function tintFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return muteColour(Math.abs(hash) % 360, 0.5);
}

function compute(url: string): Promise<string | null> {
  if (cache.has(url)) return Promise.resolve(cache.get(url)!);
  if (pending.has(url)) return pending.get(url)!;

  const job = new Promise<string | null>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const size = 16;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        let r = 0,
          g = 0,
          b = 0,
          weight = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue;
          const [, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
          // favour saturated, mid-light pixels; near-white/black count little
          const w = 0.05 + s * (1 - Math.abs(l - 0.5) * 2);
          r += data[i] * w;
          g += data[i + 1] * w;
          b += data[i + 2] * w;
          weight += w;
        }

        if (!weight) return resolve(null);
        const [h, s] = rgbToHsl(r / weight, g / weight, b / weight);
        resolve(muteColour(h, s));
      } catch {
        // tainted canvas: the server did not allow reading the pixels
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);

    // Fetch the pixels ourselves instead of img.crossOrigin: the <img> tags
    // may have cached the response (or the default avatar redirect) without
    // CORS headers, and that cached copy would taint the canvas. "reload"
    // skips the cache and refreshes it.
    fetch(url, { mode: "cors", cache: "reload" })
      .then((res) => (res.ok ? res.blob() : Promise.reject()))
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const done = img.onload;
        img.onload = (e) => {
          URL.revokeObjectURL(objectUrl);
          done?.call(img, e);
        };
        img.src = objectUrl;
      })
      .catch(() => resolve(null));
  }).then((colour) => {
    cache.set(url, colour);
    pending.delete(url);
    return colour;
  });

  pending.set(url, job);
  return job;
}

/**
 * Reactive tint for an avatar URL, with an id-based fallback
 */
export function useAvatarTint(
  src: Accessor<string | undefined>,
  fallbackId: Accessor<string>,
): Accessor<string> {
  const [tint, setTint] = createSignal<string>(tintFromId(fallbackId()));

  createEffect(
    on([src, fallbackId], ([url, id]) => {
      const fallback = tintFromId(id);
      if (!url) return setTint(fallback);

      const known = cache.get(url);
      if (known !== undefined) return setTint(known ?? fallback);

      setTint(fallback);
      compute(url).then((colour) => {
        if (src() === url) setTint(colour ?? fallback);
      });
    }),
  );

  return tint;
}
