/**
 * zz: Stoyak logo (joystick, "C3" on the Logo mockup board). At rest the
 * stick hangs limp; play() runs the rise once: it straightens, wobbles,
 * stands, then droops back to rest
 */

const SHAFT_REST = "M24 36 C24 30, 30 24, 35 27";

// offset, shaft path, knob cx/cy/r, easing of the segment that starts here.
// Easings at 26% and 90% continue the previous segment's speed, so the
// motion has no stop halfway
const FRAMES: [number, string, number, number, number, string][] = [
  [0, SHAFT_REST, 35, 27, 6, "linear"],
  [0.14, SHAFT_REST, 35, 27, 6, "cubic-bezier(.4,0,.8,.6)"],
  [
    0.26,
    "M24 36 C24 28, 27 21, 30 18",
    30,
    18,
    6.8,
    "cubic-bezier(.25,.34,.4,1)",
  ],
  [0.34, "M24 36 C24 28, 21 21, 17 15", 17, 15, 7.5, "ease-in-out"],
  [0.4, "M24 36 C24 28, 27 21, 30.5 15", 30.5, 15, 7.5, "ease-in-out"],
  [0.45, "M24 36 C24 28, 22.5 21, 20.5 14", 20.5, 14, 7.5, "ease-in-out"],
  [0.49, "M24 36 C24 28, 25 21, 26 14", 26, 14, 7.5, "ease-in-out"],
  [0.53, "M24 36 C24 28, 24 22, 24 14", 24, 14, 7.5, "linear"],
  [
    0.8,
    "M24 36 C24 28, 24 22, 24 14",
    24,
    14,
    7.5,
    "cubic-bezier(.45,0,.8,.6)",
  ],
  [
    0.9,
    "M24 36 C24 29, 26 23, 30 21",
    30,
    21,
    6.6,
    "cubic-bezier(.2,.47,.5,1)",
  ],
  [1, SHAFT_REST, 35, 27, 6, "linear"],
];

const DURATION = 3600;

export function HomeMark(props: {
  /** receives a function that plays the animation once */
  onReady?: (play: () => void) => void;
  /** rendered size in svg px (the avatar scales its fallback by 44/32) */
  size: number;
}) {
  let shaft!: SVGPathElement;
  let knob!: SVGCircleElement;
  let running: Animation | undefined;

  function play() {
    if (running?.playState === "running") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    running = shaft.animate(
      FRAMES.map(([offset, d, , , , easing]) => ({
        offset,
        d: `path("${d}")`,
        easing,
      })),
      DURATION,
    );
    knob.animate(
      FRAMES.map(([offset, , cx, cy, r, easing]) => ({
        offset,
        cx: `${cx}px`,
        cy: `${cy}px`,
        r: `${r}px`,
        easing,
      })),
      DURATION,
    );
  }

  props.onReady?.(play);

  return (
    <svg
      aria-hidden="true"
      width={props.size}
      height={props.size}
      viewBox="0 0 48 48"
      fill="currentColor"
    >
      <path
        ref={shaft}
        d={SHAFT_REST}
        stroke="currentColor"
        stroke-width="5"
        fill="none"
      />
      <circle ref={knob} cx="35" cy="27" r="6" />
      <rect x="9" y="33" width="30" height="8" rx="4" />
    </svg>
  );
}
