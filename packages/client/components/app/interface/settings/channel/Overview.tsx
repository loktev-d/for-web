import { IFormControl, createFormControl, createFormGroup } from "solid-forms";
import { Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import type { API } from "@stoat/lib";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useError } from "@revolt/i18n";
import { useDurationFormat } from "@revolt/i18n/durations";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { Form2 } from "@revolt/ui";

import { cropProcess } from "@revolt/modal/modals/CropProcess";
import { ChannelSettingsProps } from "../ChannelSettings";
import { UnsavedBar } from "../server/controls";
import {
  Field,
  FieldGrid,
  ListRow,
  SelectField,
  SettingsPage,
  SettingsSection,
  TextInput,
  Toggle,
} from "../user/voice/controls";

import { FileField, TextArea } from "./controls";

/**
 * zz: channel overview in the redesigned settings look: icon, name and
 * slowmode, description, then the age gate; changes go through the
 * unsaved changes bar (ServerSettings mockup)
 */
export default function ChannelOverview(props: ChannelSettingsProps) {
  const { t } = useLingui();
  const client = useClient();
  const err = useError();
  const { openModal } = useModals();
  const instance = useInstance();
  const duration = useDurationFormat();

  /* eslint-disable solid/reactivity */
  // we want to take the initial value only
  const editGroup = createFormGroup({
    name: createFormControl(props.channel.name),
    description: createFormControl(props.channel.description || ""),
    icon: createFormControl<string | File[] | null>(
      props.channel.animatedIconURL,
    ),
    slowmode: createFormControl<string>(
      props.channel.slowmode.toString() ?? "0",
    ),
  });
  /* eslint-enable solid/reactivity */

  function onReset() {
    editGroup.controls.name.setValue(props.channel.name);
    editGroup.controls.description.setValue(props.channel.description || "");
    editGroup.controls.icon.setValue(props.channel.animatedIconURL ?? null);
    editGroup.controls.slowmode.setValue(
      props.channel.slowmode.toString() ?? "0",
    );
  }

  async function onSubmit() {
    const changes: API.DataEditChannel = {
      remove: [],
    };

    if (editGroup.controls.name.isDirty) {
      changes.name = editGroup.controls.name.value.trim();
    }

    if (editGroup.controls.description.isDirty) {
      const description = editGroup.controls.description.value.trim();

      if (description) {
        changes.description = description;
      } else {
        changes.remove!.push("Description");
      }
    }

    if (editGroup.controls.icon.isDirty) {
      if (!editGroup.controls.icon.value) {
        changes.remove!.push("Icon");
      } else if (Array.isArray(editGroup.controls.icon.value)) {
        changes.icon = await client().uploadFile(
          "icons",
          editGroup.controls.icon.value[0],
          instance.mediaUrl,
        );
      }
    }

    if (editGroup.controls.slowmode.isDirty) {
      changes.slowmode = Number(editGroup.controls.slowmode.value);
    }

    await props.channel.edit(changes);
  }

  const submit = Form2.useSubmitHandler(editGroup, onSubmit, onReset);

  /** input handler for a text control, as Form2.TextField does */
  function onText(control: IFormControl<string>) {
    return (
      e: InputEvent & {
        currentTarget: HTMLInputElement | HTMLTextAreaElement;
      },
    ) => {
      control.setErrors(
        e.currentTarget.checkValidity() ? null : { invalid: true },
      );
      control.setValue(e.currentTarget.value);
      control.markDirty(true);
    };
  }

  const slowmodeOptions = () => [
    { value: "0", title: t`Slowmode off` },
    { value: "5", title: duration({ seconds: 5 }) },
    { value: "10", title: duration({ seconds: 10 }) },
    { value: "30", title: duration({ seconds: 30 }) },
    { value: "60", title: duration({ minutes: 1 }) },
    { value: "300", title: duration({ minutes: 5 }) },
    { value: "600", title: duration({ minutes: 10 }) },
    { value: "1800", title: duration({ minutes: 30 }) },
    { value: "3600", title: duration({ hours: 1 }) },
    { value: "7200", title: duration({ hours: 2 }) },
    { value: "21600", title: duration({ hours: 6 }) },
  ];

  return (
    <SettingsPage>
      <form onSubmit={submit}>
        <SettingsSection title={<Trans>Channel Info</Trans>}>
          <div class={form}>
            <FileField label={<Trans>Channel Icon</Trans>}>
              <Form2.FileInput
                control={editGroup.controls.icon}
                accept="image/*"
                imageJustify={false}
                maxSize={instance.limits().file_upload_size_limits["icons"]}
                process={cropProcess({
                  ratio: 1,
                  ratioLabel: t`Square`,
                  openModal,
                  allowModeToggle: false,
                  dialogTitle: t`Crop Channel Icon`,
                })}
              />
            </FileField>

            <FieldGrid>
              <Field label={<Trans>Channel Name</Trans>}>
                <TextInput
                  name="name"
                  required
                  minlength={1}
                  maxlength={32}
                  value={editGroup.controls.name.value}
                  onInput={onText(editGroup.controls.name)}
                />
              </Field>
              <Show when={props.channel.type === "TextChannel"}>
                <Field label={<Trans>Channel Slowmode</Trans>}>
                  <SelectField
                    value={editGroup.controls.slowmode.value}
                    options={slowmodeOptions()}
                    onChange={(value) => {
                      editGroup.controls.slowmode.setValue(value);
                      editGroup.controls.slowmode.markDirty(true);
                    }}
                  />
                </Field>
              </Show>
            </FieldGrid>

            <Field label={<Trans>Channel Description</Trans>}>
              <TextArea
                name="description"
                rows={3}
                maxlength={1024}
                placeholder={t`This channel is about...`}
                value={editGroup.controls.description.value}
                onInput={onText(editGroup.controls.description)}
              />
            </Field>

            <Show when={editGroup.errors?.error}>
              <div class={errorText}>{err(editGroup.errors!.error)}</div>
            </Show>
          </div>
        </SettingsSection>
      </form>

      <SettingsSection list title={<Trans>Age restriction</Trans>}>
        <ListRow
          title={<Trans>Mark as Mature</Trans>}
          description={
            <Trans>
              Users will be asked to confirm their age before opening this
              channel.
            </Trans>
          }
          trailing={
            // the confirmation modal does the change
            <Toggle
              label={t`Mark as Mature`}
              checked={!!props.channel.mature}
              onChange={() =>
                openModal({
                  type: "channel_toggle_mature",
                  channel: props.channel,
                })
              }
            />
          }
        />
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
