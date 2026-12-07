import { css } from "styled-system/css";

/**
 * zz: small ring spinner for a call that is (re)connecting: grey track,
 * amber arc
 */
export function CallSpinner(props: { size?: number }) {
  return (
    <span
      class={spinner}
      role="progressbar"
      aria-busy="true"
      style={{
        width: `${props.size ?? 16}px`,
        height: `${props.size ?? 16}px`,
        "border-width": `${Math.max(2, Math.round((props.size ?? 16) / 9))}px`,
      }}
    />
  );
}

const spinner = css({
  flexShrink: 0,
  display: "inline-block",
  boxSizing: "border-box",
  borderRadius: "50%",
  borderStyle: "solid",
  borderColor: "#3a3d44",
  borderTopColor: "var(--md-sys-color-primary)",
  animation: "spin 0.8s linear infinite",
  _motionReduce: { animationDuration: "2.4s" },
});
