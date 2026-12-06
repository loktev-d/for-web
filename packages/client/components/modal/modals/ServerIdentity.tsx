import { createFormControl } from "solid-forms";
import { Show, createSignal } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { API } from "@stoat/lib";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { useClient } from "@revolt/client";
import { useInstance } from "@revolt/instance";
import { Dialog, DialogProps, Form2 } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { cropProcess } from "./CropProcess";
import { DialogField, DialogForm } from "./_form";

/**
 * Modal to update the user's server identity
 *
 * zz: redesigned inputs; avatar picker as on the profile settings page
 * (Form2.FileInput under a 13px label, square crop)
 */
export function ServerIdentityModal(
  props: DialogProps & Modals & { type: "server_identity" },
) {
  const { t } = useLingui();
  const client = useClient();
  const { showError, openModal } = useModals();
  const instance = useInstance();

  /* eslint-disable solid/reactivity */
  // the file input works on a form control, keep one for the avatar
  const avatar = createFormControl<string | File[] | null>(
    props.member.animatedAvatarURL,
  );
  const initialNickname = props.member.nickname ?? "";
  const initialPronouns = props.member.pronouns ?? "";
  const [nickname, setNickname] = createSignal(initialNickname);
  const [pronouns, setPronouns] = createSignal(initialPronouns);
  /* eslint-enable solid/reactivity */

  const [pending, setPending] = createSignal(false);
  const canSubmit = () => avatar.isValid && !pending();

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      const changes: API.DataMemberEdit = {
        remove: [],
      };

      if (nickname() !== initialNickname) {
        const value = nickname().trim();
        if (value) {
          changes.nickname = value;
        } else {
          changes.remove!.push("Nickname");
        }
      }

      if (avatar.isDirty) {
        if (!avatar.value) {
          changes.remove!.push("Avatar");
        } else if (Array.isArray(avatar.value)) {
          changes.avatar = await client().uploadFile(
            "avatars",
            avatar.value[0],
            instance.mediaUrl,
          );
        }
      }

      if (pronouns() !== initialPronouns) {
        if (!pronouns()) {
          changes.remove?.push("Pronouns");
        } else {
          changes.pronouns = pronouns();
        }
      }

      await props.member.edit(changes);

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
      title={
        <Show
          when={props.member.user?.self}
          fallback={
            <Trans>
              Change{" "}
              {props.member.nickname ??
                props.member.user?.displayName ??
                props.member.user?.username}
              's nickname
            </Trans>
          }
        >
          <Trans>Change identity on {props.member.server!.name}</Trans>
        </Show>
      }
      minWidth={440}
      actions={[
        { text: <Trans>Cancel</Trans> },
        {
          text: <Trans>Save</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          isDisabled: !canSubmit(),
        },
      ]}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <Show when={props.member.user?.self}>
          <div class={fileField}>
            <span>
              <Trans>Server Avatar</Trans>
            </span>
            <Form2.FileInput
              control={avatar}
              accept="image/*"
              imageJustify={false}
              maxSize={instance.limits().file_upload_size_limits["avatars"]}
              process={cropProcess({
                ratio: 1,
                ratioLabel: t`Square`,
                openModal,
                allowModeToggle: false,
                dialogTitle: t`Crop Avatar`,
                circularMask: true,
              })}
            />
          </div>
        </Show>
        <div class={fields} data-single={!props.member.user?.self}>
          <DialogField label={<Trans>Nickname</Trans>}>
            <TextInput
              name="nickname"
              autofocus
              minlength={1}
              maxlength={32}
              placeholder={props.member.user?.displayName}
              value={nickname()}
              onInput={(e) => setNickname(e.currentTarget.value)}
            />
          </DialogField>
          <Show when={props.member.user?.self}>
            <DialogField label={<Trans>Pronouns</Trans>}>
              <TextInput
                name="pronouns"
                minlength={1}
                maxlength={24}
                value={pronouns()}
                onInput={(e) => setPronouns(e.currentTarget.value)}
              />
            </DialogField>
          </Show>
        </div>
      </DialogForm>
    </Dialog>
  );
}

// same label look as DialogField: 13px, 6px above the control
const fileField = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

// zz: nickname and pronouns side by side, 12px apart (profile FieldGrid)
const fields = css({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "12px",
  "&[data-single=true]": { gridTemplateColumns: "minmax(0, 1fr)" },
  _phone: { gridTemplateColumns: "minmax(0, 1fr)" },
});
