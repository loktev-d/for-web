import { createCountdownFromNow } from "@solid-primitives/date";
import { Match, Show, Switch, createMemo } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Channel, User } from "@stoat/lib";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { useDurationFormat } from "@revolt/i18n/durations";
import { useUsers } from "@revolt/markdown/users";
import { OverflowingText, Symbol } from "@revolt/ui";

interface Props {
  channel: Channel;
}

/**
 * Display composition
 */
export function CompositionInfo(props: Props) {
  const { t } = useLingui();
  const durationFormat = useDurationFormat();
  const client = useClient();

  const isSlowmodeExempt = () => props.channel.havePermission("BypassSlowmode");

  const slowmodeCountdown = createMemo(() => {
    if (!props.channel.slowmode || isSlowmodeExempt()) return 0;

    const entry = props.channel.userSlowmode();
    if (!entry) return;

    const receivedAt = entry.receivedAt ?? Date.now();
    // Add 100 ms here so the countdown has a bit to render
    const targetTs = receivedAt + 100 + entry.retry_after * 1000;
    return createCountdownFromNow(targetTs);
  });

  const cooldownRemaining = createMemo(() => {
    const cd = slowmodeCountdown();

    if (!cd) return 0;

    const [store] = cd;

    const h = store.hours ?? 0;
    const m = store.minutes ?? 0;
    const s = store.seconds ?? 0;

    const totalSeconds = h * 3600 + m * 60 + s;
    return totalSeconds > 0 ? totalSeconds : 0;
  });

  const slowmodeText = createMemo(() => {
    const cd = slowmodeCountdown();

    if (!cd) return "";

    const [store] = cd;

    return durationFormat(
      { seconds: store.seconds, minutes: store.minutes, hours: store.hours },
      { style: "digital" },
    );
  });

  const slowmodeWaitTime = createMemo(() => {
    const s = props.channel.slowmode;
    if (!s) return "";
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;

    return durationFormat({ seconds: sec, minutes: m, hours: h });
  });

  /**
   * Generate list of user IDs
   * @returns User IDs
   */
  const users = useUsers(
    () =>
      (
        props.channel.typing.filter(
          (user) =>
            typeof user !== "undefined" &&
            user.id !== client().user?.id &&
            user.relationship !== "Blocked",
        ) as User[]
      )
        .sort((a, b) => a!.id.toUpperCase().localeCompare(b!.id.toUpperCase()))
        .map((user) => user.id),
    true,
  );

  // zz: a fixed 22px row under the composer, as in the mockup, so the box
  // does not jump when someone starts typing
  return (
    <Bar data-empty={!users().length && !props.channel.slowmode}>
      <Show when={users().length}>
        <span class={dots()} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <OverflowingText>
          <Switch fallback={<Trans>Several people are typing…</Trans>}>
            <Match when={users().length === 1}>
              <Trans>
                <b>{users()[0]!.username}</b> is typing…
              </Trans>
            </Match>
            <Match when={users().length < 5}>
              <Trans>
                <b>
                  {users()
                    .slice(0, -1)
                    .map((user) => user!.username)
                    .join(", ")}
                </b>{" "}
                and <b>{users().slice(-1)[0]!.username}</b> are typing…
              </Trans>
            </Match>
          </Switch>
        </OverflowingText>
      </Show>
      <Show when={props.channel.slowmode}>
        <div
          class={SlowmodeHolder()}
          use:floating={{
            tooltip: {
              placement: "top",
              content: t`Members can send one message every ${slowmodeWaitTime()}.`,
            },
          }}
        >
          <Symbol style={{ "font-size": "1rem" }}>schedule</Symbol>
          <SlowmodeText>
            <Switch fallback={t`Slowmode is enabled.`}>
              <Match when={isSlowmodeExempt()}>{t`Slowmode Immune`}</Match>
              <Match when={cooldownRemaining() > 0}>{slowmodeText()}</Match>
            </Switch>
          </SlowmodeText>
        </div>
      </Show>
    </Bar>
  );
}

/**
 * Three dots in front of the names, a wave running through them
 */
const dots = cva({
  base: {
    display: "flex",
    gap: "3px",
    flexShrink: 0,
    "& span": {
      width: "5px",
      height: "5px",
      borderRadius: "50%",
      background: "var(--md-sys-color-on-surface-variant)",
      animation: "typingDot 1.2s ease-in-out infinite",
    },
    "& span:nth-child(2)": { animationDelay: "0.15s" },
    "& span:nth-child(3)": { animationDelay: "0.3s" },
    // the mockup's three fixed shades, without motion
    "@media (prefers-reduced-motion: reduce)": {
      "& span": { animation: "none" },
      "& span:nth-child(2)": { background: "var(--md-sys-color-outline)" },
      "& span:nth-child(3)": {
        background:
          "color-mix(in srgb, var(--md-sys-color-outline) 55%, var(--md-sys-color-surface-container-high))",
      },
    },
  },
});

/**
 * Styles for the typing indicator
 */
const Bar = styled("div", {
  base: {
    height: "22px",
    flexShrink: 0,
    margin: "0 8px 6px",
    paddingLeft: "6px",

    display: "flex",
    gap: "6px",

    userSelect: "none",
    alignItems: "center",
    flexDirection: "row",

    fontSize: "12px",
    color: "var(--md-sys-color-on-surface-variant)",

    "& b": {
      fontWeight: 600,
      color: "var(--md-sys-color-on-surface)",
    },

    // zz: on a phone it sits above the composer, 14px from the screen edge,
    // and takes no room while nobody is typing
    _phone: {
      marginInline: "6px",
      marginBottom: "2px",
      paddingLeft: 0,
      "&[data-empty=true]": { display: "none" },
    },
  },
});

const SlowmodeHolder = cva({
  base: {
    display: "flex",
    alignItems: "center",
    marginLeft: "auto",
    gap: "var(--gap-sm)",
    color: "var(--md-sys-color-outline)",
    flexShrink: 0,
  },
});

const SlowmodeText = styled("span", {
  base: {
    fontSize: "0.75rem",
    fontWeight: "600",
  },
});
