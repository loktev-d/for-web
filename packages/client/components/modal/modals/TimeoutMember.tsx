import { createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { useMutation } from "@tanstack/solid-query";

import { ChoiceGroup } from "@revolt/app/interface/settings/user/voice/controls";
import { useDurationFormat } from "@revolt/i18n/durations";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogText } from "./_form";
import { DialogBody, DialogGroup, DialogTarget } from "./_target";

const DURATION_SECONDS = [
  "60",
  "300",
  "600",
  "3600",
  "86400",
  "604800",
] as const;

type DurationKey = (typeof DURATION_SECONDS)[number];

/**
 * Timeout a server member
 *
 * zz: redesigned: member in a quote block, durations as a compact
 * 3-column ChoiceGroup (40px tiles)
 */
export function TimeoutMemberModal(
  props: DialogProps & Modals & { type: "timeout_member" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const [seconds, setSeconds] = createSignal<DurationKey>("60");

  const duration = useDurationFormat();

  const labels: Record<DurationKey, string> = {
    "60": duration({ minutes: 1 }, { style: "short" }),
    "300": duration({ minutes: 5 }, { style: "short" }),
    "600": duration({ minutes: 10 }, { style: "short" }),
    "3600": duration({ hours: 1 }, { style: "short" }),
    "86400": duration({ days: 1 }, { style: "short" }),
    "604800": duration({ weeks: 1 }, { style: "short" }),
  };

  const timeout = useMutation(() => ({
    mutationFn: () =>
      props.member.setTimeout(
        new Date(Date.now() + Number(seconds()) * 1000).toISOString(),
      ),
    onError: showError,
  }));

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={<Trans>Timeout Member</Trans>}
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Timeout</Trans>,
          onClick: timeout.mutateAsync,
          danger: true,
        },
      ]}
      isDisabled={timeout.isPending}
    >
      <DialogBody>
        <DialogTarget
          src={props.member.user?.animatedAvatarURL}
          name={props.member.user?.username}
        />
        <DialogText>
          <Trans>
            {props.member.user?.username} will not be able to interact with the
            server until the timeout expires.
          </Trans>
        </DialogText>
        <DialogGroup label={<Trans>Duration</Trans>}>
          <ChoiceGroup
            label={t`Duration`}
            columns={3}
            value={seconds()}
            onChange={setSeconds}
            options={DURATION_SECONDS.map((key) => ({
              value: key,
              title: labels[key],
            }))}
          />
        </DialogGroup>
      </DialogBody>
    </Dialog>
  );
}
