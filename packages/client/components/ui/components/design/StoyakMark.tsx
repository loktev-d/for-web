/**
 * zz: Stoyak logo (joystick, "C3" on the Logo mockup board). At rest the
 * stick stands; play() droops it limp, then it straightens, wobbles and
 * stands again
 */

const UP = "M24 36 C24 28, 24 22, 24 14";
const LIMP = "M24 36 C24 30, 30 24, 35 27";

// ms from the previous frame, shaft path, knob cx/cy/r, easing of the
// segment that starts here. Easings around the midway frames keep the
// speed, so droop and rise have no stop halfway
const STEPS: [number, string, number, number, number, string][] = [
  [0, UP, 24, 14, 7.5, "cubic-bezier(.45,0,.8,.6)"],
  [
    360,
    "M24 36 C24 29, 26 23, 30 21",
    30,
    21,
    6.6,
    "cubic-bezier(.2,.47,.5,1)",
  ],
  [360, LIMP, 35, 27, 6, "linear"],
  [400, LIMP, 35, 27, 6, "cubic-bezier(.4,0,.8,.6)"],
  [
    432,
    "M24 36 C24 28, 27 21, 30 18",
    30,
    18,
    6.8,
    "cubic-bezier(.25,.34,.4,1)",
  ],
  [288, "M24 36 C24 28, 21 21, 17 15", 17, 15, 7.5, "ease-in-out"],
  [216, "M24 36 C24 28, 27 21, 30.5 15", 30.5, 15, 7.5, "ease-in-out"],
  [180, "M24 36 C24 28, 22.5 21, 20.5 14", 20.5, 14, 7.5, "ease-in-out"],
  [144, "M24 36 C24 28, 25 21, 26 14", 26, 14, 7.5, "ease-in-out"],
  [144, UP, 24, 14, 7.5, "linear"],
];

const DURATION = STEPS.reduce((sum, [ms]) => sum + ms, 0);

const FRAMES = STEPS.reduce<[number, string, number, number, number, string][]>(
  (frames, [ms, ...rest]) => {
    const at =
      (frames.length ? frames[frames.length - 1][0] : 0) + ms / DURATION;
    return [...frames, [Math.min(at, 1), ...rest]];
  },
  [],
);

export function StoyakMark(props: {
  /** receives a function that plays the animation once */
  onReady?: (play: () => void) => void;
  /** rendered size in px (inside an avatar, svg units) */
  size: number;
}) {
  let shaft!: SVGPathElement;
  let knob!: SVGCircleElement;
  let running: Animation | undefined;

  function play() {
    if (running?.playState === "running") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // zz: Safari cannot animate the CSS `d` path, the knob would fly off the
    // still shaft; keep the mark upright there
    if (!CSS.supports("d", 'path("M0 0")')) return;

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
        d={UP}
        stroke="currentColor"
        stroke-width="5"
        fill="none"
      />
      <circle ref={knob} cx="24" cy="14" r="7.5" />
      <rect x="9" y="33" width="30" height="8" rx="4" />
    </svg>
  );
}
