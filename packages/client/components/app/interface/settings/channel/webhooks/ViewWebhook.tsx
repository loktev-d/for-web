import { IFormControl, createFormControl, createFormGroup } from "solid-forms";
import { Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { API, ChannelWebhook } from "@stoat/lib";
import { useMutation } from "@tanstack/solid-query";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useError } from "@revolt/i18n";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { Form2, Symbol, useSnackbar } from "@revolt/ui";

import { useSettingsNavigation } from "../../Settings";
import { UnsavedBar } from "../../server/controls";
import {
  ActionButton,
  ButtonRow,
  Field,
  SettingsPage,
  SettingsSection,
  TextInput,
} from "../../user/voice/controls";
import { FileField, InputRow } from "../controls";

/**
 * zz: one webhook, laid out like the bot page: name + avatar (saved with
 * the unsaved changes bar), its URL to copy, then delete
 */
export function ViewWebhook(props: { webhook: ChannelWebhook }) {
  const { t } = useLingui();
  const client = useClient();
  const err = useError();
  const snackbar = useSnackbar();
  const { showError } = useModals();
  const { navigate } = useSettingsNavigation();
  const instance = useInstance();

  /* eslint-disable solid/reactivity */
  const editGroup = createFormGroup({
    name: createFormControl(props.webhook.name),
    avatar: createFormControl<string | File[] | null>(props.webhook.avatarURL),
  });
  /* eslint-enable solid/reactivity */

  const deleteWebhook = useMutation(() => ({
    mutationFn: () => props.webhook.delete(),
    onSuccess() {
      navigate("webhooks");
    },
    onError: showError,
  }));

  const url = () =>
    client().options.baseURL +
    `/webhooks/${props.webhook.id}/${props.webhook.token}`;

  async function onSubmit() {
    const changes: API.DataEditWebhook = {
      remove: [],
    };

    if (editGroup.controls.name.isDirty) {
      changes.name = editGroup.controls.name.value.trim();
    }

    if (editGroup.controls.avatar.isDirty) {
      if (!editGroup.controls.avatar.value) {
        changes.remove!.push("Avatar");
      } else if (Array.isArray(editGroup.controls.avatar.value)) {
        changes.avatar = await client().uploadFile(
          "avatars",
          editGroup.controls.avatar.value[0],
          instance.mediaUrl,
        );
      }
    }

    await props.webhook.edit(changes);
  }

  function onReset() {
    editGroup.controls.name.setValue(props.webhook.name);
    editGroup.controls.avatar.setValue(props.webhook.avatarURL ?? null);
  }

  const submit = Form2.useSubmitHandler(editGroup, onSubmit, onReset);

  /** input handler for a text control, as Form2.TextField does */
  function onText(control: IFormControl<string>) {
    return (e: InputEvent & { currentTarget: HTMLInputElement }) => {
      control.setErrors(
        e.currentTarget.checkValidity() ? null : { invalid: true },
      );
      control.setValue(e.currentTarget.value);
      control.markDirty(true);
    };
  }

  function copyUrl() {
    navigator.clipboard.writeText(url());
    snackbar.show({
      message: t`Webhook URL copied to clipboard`,
      placement: "bottom",
      closeable: true,
    });
  }

  return (
    <SettingsPage>
      <form onSubmit={submit}>
        <SettingsSection title={<Trans>Profile</Trans>}>
          <div class={form}>
            <Field label={<Trans>Webhook Name</Trans>}>
              <TextInput
                name="name"
                required
                minlength={1}
                maxlength={32}
                value={editGroup.controls.name.value}
                onInput={onText(editGroup.controls.name)}
              />
            </Field>
            <FileField label={<Trans>Webhook Icon</Trans>}>
              <Form2.FileInput
                control={editGroup.controls.avatar}
                accept="image/*"
                imageJustify={false}
                maxSize={instance.limits().file_upload_size_limits["icons"]}
              />
            </FileField>
            <Show when={editGroup.errors?.error}>
              <div class={errorText}>{err(editGroup.errors!.error)}</div>
            </Show>
          </div>
        </SettingsSection>
      </form>

      <SettingsSection title={<Trans>Webhook URL</Trans>}>
        <InputRow>
          <TextInput
            readOnly
            value={url()}
            aria-label={t`Webhook URL`}
            onFocus={(e) => e.currentTarget.select()}
          />
          <ActionButton onClick={copyUrl}>
            <Symbol size={18}>content_copy</Symbol>
            <Trans>Copy</Trans>
          </ActionButton>
        </InputRow>
      </SettingsSection>

      <SettingsSection title={<Trans>Danger zone</Trans>}>
        <ButtonRow>
          <ActionButton
            variant="danger"
            disabled={deleteWebhook.isPending}
            onClick={() => deleteWebhook.mutate()}
          >
            <Trans>Delete webhook</Trans>
          </ActionButton>
        </ButtonRow>
      </SettingsSection>

      <Show when={editGroup.isDirty || editGroup.isPending}>
        <UnsavedBar
          pending={editGroup.isPending}
          canSave={Form2.canSubmit(editGroup)}
          onReset={() => Form2.reset(editGroup, onReset)}
          onSave={() => submit(new Event("submit"))}
        />
      </Show>
    </SettingsPage>
  );
}

const form = css({
  display: "flex",
  flexDirection: "column",
  gap: "18px",
});

const errorText = css({
  fontSize: "12px",
  color: "var(--md-sys-color-error)",
});
