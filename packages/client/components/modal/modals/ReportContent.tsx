import { Match, Switch, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { API, Message as MessageI, Server, User } from "@stoat/lib";

import { SelectField } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm } from "./_form";
import { DialogTarget, MessageQuote, TextArea } from "./_target";

const CONTENT_REPORT_REASONS: API.ContentReportReason[] = [
  "Illegal",
  "IllegalGoods",
  "IllegalExtortion",
  "IllegalPornography",
  "IllegalHacking",
  "ExtremeViolence",
  "PromotesHarm",
  "UnsolicitedSpam",
  "Raid",
  "SpamAbuse",
  "ScamsFraud",
  "Malware",
  "Harassment",
  "NoneSpecified",
];

const USER_REPORT_REASONS: API.UserReportReason[] = [
  "UnsolicitedSpam",
  "SpamAbuse",
  "InappropriateProfile",
  "Impersonation",
  "BanEvasion",
  "Underage",
  "NoneSpecified",
];

/**
 * Modal to report content
 *
 * zz: redesigned: target in a quote block (message preview per the
 * Overlays mockup), native select for the reason, textarea for details
 */
export function ReportContentModal(
  props: DialogProps & Modals & { type: "report_content" },
) {
  const { t } = useLingui();
  const { showError } = useModals();

  const strings: Record<
    API.ContentReportReason | API.UserReportReason,
    string
  > = {
    Illegal: t`Content breaks one or more laws`,
    IllegalGoods: t`Drugs or illegal goods`,
    IllegalExtortion: t`Extortion or blackmail`,
    IllegalPornography: t`Revenge or underage pornography`,
    IllegalHacking: t`Illegal hacking or cracking`,
    ExtremeViolence: t`Extreme violence, gore or animal cruelty`,
    PromotesHarm: t`Promotes harm`,
    UnsolicitedSpam: t`Unsolicited advertising or spam`,
    Raid: t`Raid or spam attack`,
    SpamAbuse: t`Spam or similar platform abuse`,
    ScamsFraud: t`Scams or fraud`,
    Malware: t`Malware or phishing`,
    Harassment: t`Harassment or cyberbullying`,
    NoneSpecified: t`Other`,

    InappropriateProfile: t`User's profile has inappropriate content`,
    Impersonation: t`Impersonation`,
    BanEvasion: t`Ban evasion`,
    Underage: t`Not of minimum age to use the platform`,
  };

  const [category, setCategory] = createSignal("");
  const [detail, setDetail] = createSignal("");
  const [pending, setPending] = createSignal(false);

  const reasons =
    // eslint-disable-next-line solid/reactivity
    props.target instanceof User ? USER_REPORT_REASONS : CONTENT_REPORT_REASONS;

  async function onSubmit() {
    // category is required (was a required form control)
    if (!category() || pending()) return;
    setPending(true);
    try {
      if (category() === "NoneSpecified" && !detail()) {
        throw new Error("NoReasonProvided");
      }

      await props.client.api.post("/safety/report", {
        content:
          props.target instanceof User
            ? {
                type: "User",
                id: props.target.id,
                report_reason: category() as API.UserReportReason,
                message_id: props.contextMessage?.id,
              }
            : props.target instanceof Server
              ? {
                  type: "Server",
                  id: props.target.id,
                  report_reason: category() as API.ContentReportReason,
                }
              : {
                  type: "Message",
                  id: props.target.id,
                  report_reason: category() as API.ContentReportReason,
                },
        additional_context: detail(),
      });
      props.onClose();
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      minWidth={440}
      title={
        <Switch>
          <Match when={props.target instanceof User}>
            <Trans>Tell us what's wrong with this user</Trans>
          </Match>
          <Match when={props.target instanceof Server}>
            <Trans>Tell us what's wrong with this server</Trans>
          </Match>
          <Match when={props.target instanceof MessageI}>
            <Trans>Tell us what's wrong with this message</Trans>
          </Match>
        </Switch>
      }
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Report</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          isDisabled: !category() || pending(),
        },
      ]}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <Switch>
          <Match when={props.target instanceof User && props.target}>
            {(user) => (
              <DialogTarget
                src={user().animatedAvatarURL}
                name={user().displayName}
              />
            )}
          </Match>
          <Match when={props.target instanceof Server && props.target}>
            {(server) => (
              <DialogTarget
                src={server().animatedIconURL}
                name={server().name}
              />
            )}
          </Match>
          <Match when={props.target instanceof MessageI && props.target}>
            {(message) => <MessageQuote message={message()} />}
          </Match>
        </Switch>

        <DialogField label={<Trans>Reason for report</Trans>}>
          <SelectField
            value={category()}
            onChange={setCategory}
            options={[
              { value: "", title: t`Please select a reason` },
              ...reasons.map((value) => ({ value, title: strings[value] })),
            ]}
          />
        </DialogField>

        <DialogField label={<Trans>Give us some detail</Trans>}>
          <TextArea
            name="detail"
            value={detail()}
            onInput={(e) => setDetail(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}
