import { IFormControl, createFormControl, createFormGroup } from "solid-forms";
import { JSX, Show, createEffect, on } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import type { API } from "@stoat/lib";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useError } from "@revolt/i18n";
import { useInstance } from "@revolt/instance";
import { Form2 } from "@revolt/ui";

import { useModals } from "@revolt/modal";
import { cropProcess } from "@revolt/modal/modals/CropProcess";
import { ServerSettingsProps } from "../ServerSettings";
import {
  Field,
  FieldGrid,
  Hint,
  SelectField,
  SettingsPage,
  SettingsSection,
  TextInput,
} from "../user/voice/controls";

import { TextArea, UnsavedBar, fieldLabel } from "./controls";

/**
 * Server overview
 */
export default function ServerOverview(props: ServerSettingsProps) {
  const { t } = useLingui();
  const err = useError();
  const client = useClient();
  const instance = useInstance();
  const { openModal } = useModals();

  /* eslint-disable solid/reactivity */
  const editGroup = createFormGroup({
    name: createFormControl(props.server.name),
    description: createFormControl(props.server.description || ""),
    icon: createFormControl<string | File[] | null>(
      props.server.animatedIconURL,
    ),
    banner: createFormControl<string | File[] | null>(props.server.bannerURL),
    sys_user_joined: createFormControl(
      props.server.systemMessages?.user_joined ?? "none",
    ),
    sys_user_left: createFormControl(
      props.server.systemMessages?.user_left ?? "none",
    ),
    sys_user_kicked: createFormControl(
      props.server.systemMessages?.user_kicked ?? "none",
    ),
    sys_user_banned: createFormControl(
      props.server.systemMessages?.user_banned ?? "none",
    ),
  });

  const channels = () =>
    props.server.channels.map((channel) => ({
      item: channel,
      value: channel.id,
    }));
  /* eslint-enable solid/reactivity */

  // update fields (if they are not dirty) ourselves:
  createEffect(
    on(
      () => props.server.name,
      (name) =>
        !editGroup.controls.name.isDirty &&
        editGroup.controls.name.setValue(name),
      { defer: true },
    ),
  );

  createEffect(
    on(
      () => props.server.description,
      (description) =>
        description &&
        !editGroup.controls.description.isDirty &&
        editGroup.controls.description.setValue(description),
      { defer: true },
    ),
  );

  createEffect(
    on(
      () => props.server.animatedIconURL,
      (icon) =>
        !editGroup.controls.icon.isDirty &&
        editGroup.controls.icon.setValue(icon ?? null),
      { defer: true },
    ),
  );

  createEffect(
    on(
      () => props.server.bannerURL,
      (banner) =>
        !editGroup.controls.banner.isDirty &&
        editGroup.controls.banner.setValue(banner ?? null),
      { defer: true },
    ),
  );

  function onReset() {
    editGroup.controls.name.setValue(props.server.name);
    editGroup.controls.description.setValue(props.server.description || "");
    editGroup.controls.icon.setValue(props.server.animatedIconURL ?? null);
    editGroup.controls.banner.setValue(props.server.bannerURL ?? null);
    editGroup.controls.sys_user_joined.setValue(
      props.server.systemMessages?.user_joined ?? "none",
    );
    editGroup.controls.sys_user_left.setValue(
      props.server.systemMessages?.user_left ?? "none",
    );
    editGroup.controls.sys_user_kicked.setValue(
      props.server.systemMessages?.user_kicked ?? "none",
    );
    editGroup.controls.sys_user_banned.setValue(
      props.server.systemMessages?.user_banned ?? "none",
    );
  }

  async function onSubmit() {
    const changes: API.DataEditServer = {
      remove: [],
      system_messages: {
        // empty object => remove every system_message channel
        ...(props.server.systemMessages ?? {}),
      },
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

    if (editGroup.controls.banner.isDirty) {
      if (!editGroup.controls.banner.value) {
        changes.remove!.push("Banner");
      } else if (Array.isArray(editGroup.controls.banner.value)) {
        changes.banner = await client().uploadFile(
          "banners",
          editGroup.controls.banner.value[0],
          instance.mediaUrl,
        );
      }
    }

    if (editGroup.controls.sys_user_joined.isDirty) {
      if (
        editGroup.controls.sys_user_joined.value == "none" &&
        changes.system_messages?.user_joined
      ) {
        delete changes.system_messages.user_joined;
      } else {
        changes.system_messages!.user_joined =
          editGroup.controls.sys_user_joined.value;
      }
    }

    if (editGroup.controls.sys_user_left.isDirty) {
      if (
        editGroup.controls.sys_user_left.value == "none" &&
        changes.system_messages?.user_left
      ) {
        delete changes.system_messages.user_left;
      } else {
        changes.system_messages!.user_left =
          editGroup.controls.sys_user_left.value;
      }
    }

    if (editGroup.controls.sys_user_kicked.isDirty) {
      if (
        editGroup.controls.sys_user_kicked.value == "none" &&
        changes.system_messages?.user_kicked
      ) {
        delete changes.system_messages.user_kicked;
      } else {
        changes.system_messages!.user_kicked =
          editGroup.controls.sys_user_kicked.value;
      }
    }

    if (editGroup.controls.sys_user_banned.isDirty) {
      if (
        editGroup.controls.sys_user_banned.value == "none" &&
        changes.system_messages?.user_banned
      ) {
        delete changes.system_messages.user_banned;
      } else {
        changes.system_messages!.user_banned =
          editGroup.controls.sys_user_banned.value;
      }
    }

    await props.server.edit(changes);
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

  const channelOptions = () => [
    { value: "none", title: t`Disabled` },
    ...channels().map((entry) => ({
      value: entry.value,
      title: entry.item.name,
    })),
  ];

  /** one system message channel picker */
  const SystemChannel = (local: {
    label: JSX.Element;
    control: IFormControl<string>;
  }) => (
    <Field label={local.label}>
      <SelectField
        value={local.control.value}
        options={channelOptions()}
        onChange={(value) => {
          local.control.setValue(value);
          local.control.markDirty(true);
        }}
      />
    </Field>
  );

  // zz: laid out like the redesigned profile editor
  return (
    <SettingsPage>
      <form onSubmit={submit} class={sections}>
        <SettingsSection title={<Trans>Server Info</Trans>}>
          <div class={form}>
            <FieldGrid>
              <div class={fieldLabel}>
                <span>
                  <Trans>Server Icon</Trans>
                </span>
                <Form2.FileInput
                  control={editGroup.controls.icon}
                  accept="image/*"
                  imageJustify={false}
                  maxSize={instance.limits().file_upload_size_limits["icons"]}
                  process={cropProcess({
                    ratio: 1,
                    ratioLabel: t`Square`,
                    openModal,
                    circularMask: true,
                    allowModeToggle: false,
                    dialogTitle: t`Crop Server Icon`,
                  })}
                />
              </div>
              <div class={fieldLabel}>
                <span>
                  <Trans>Server Banner</Trans>
                </span>
                <Form2.FileInput
                  control={editGroup.controls.banner}
                  accept="image/*"
                  imageAspect="232/100"
                  imageRounded={false}
                  imageJustify={false}
                  maxSize={instance.limits().file_upload_size_limits["banners"]}
                  process={cropProcess({
                    ratio: 232 / 100,
                    ratioLabel: t`Banner`,
                    openModal,
                    allowModeToggle: false,
                    dialogTitle: t`Crop Server Banner`,
                  })}
                />
              </div>
            </FieldGrid>

            <Field label={<Trans>Server Name</Trans>}>
              <TextInput
                name="name"
                minlength={1}
                maxlength={32}
                value={editGroup.controls.name.value}
                required
                onInput={onText(editGroup.controls.name)}
              />
            </Field>

            <Field label={<Trans>Server Description</Trans>}>
              <TextArea
                name="description"
                maxlength={1024}
                rows={3}
                value={editGroup.controls.description.value}
                placeholder={t`This server is about...`}
                onInput={onText(editGroup.controls.description)}
              />
            </Field>
          </div>
        </SettingsSection>

        <SettingsSection title={<Trans>System message channels</Trans>}>
          <FieldGrid>
            <SystemChannel
              label={<Trans>User Joined</Trans>}
              control={editGroup.controls.sys_user_joined}
            />
            <SystemChannel
              label={<Trans>User Left</Trans>}
              control={editGroup.controls.sys_user_left}
            />
            <SystemChannel
              label={<Trans>User Kicked</Trans>}
              control={editGroup.controls.sys_user_kicked}
            />
            <SystemChannel
              label={<Trans>User Banned</Trans>}
              control={editGroup.controls.sys_user_banned}
            />
          </FieldGrid>
        </SettingsSection>

        <Show when={editGroup.errors?.error}>
          <Hint>
            <span class={errorText}>{err(editGroup.errors!.error)}</span>
          </Hint>
        </Show>
      </form>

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

const errorText = css({ color: "var(--md-sys-color-error)" });

/** zz: same 26px gap as SettingsPage, for the sections inside the form */
const sections = css({
  display: "flex",
  flexDirection: "column",
  gap: "26px",
  _phone: { gap: "22px" },
});
