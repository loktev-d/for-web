import { Show, createMemo } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { API, Server, ServerRole } from "@stoat/lib";
import { createFormControl, createFormGroup } from "solid-forms";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useError } from "@revolt/i18n";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { Form2 } from "@revolt/ui";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { cropProcess } from "@revolt/modal/modals/CropProcess";

import { ChannelPermissionsEditor } from "../../channel/permissions/ChannelPermissionsEditor";
import {
  Field,
  FieldGrid,
  SettingsSection,
  SwitchRow,
} from "../../user/voice/controls";
import {
  ColourSwatches,
  FieldGroup,
  ghostButton,
  textInput,
} from "../controls";

/**
 * zz: role editor laid out as the ServerSettings mockup:
 * name + colour, the permission switches, then icon / hoist / actions
 */
export function ServerRoleEditor(props: {
  context: Server;
  roleId: string;
  /** called once the role is gone */
  onDeleted?: () => void;
}) {
  const { t } = useLingui();
  const client = useClient();
  const err = useError();
  const { openModal } = useModals();
  const instance = useInstance();

  const role = createMemo(
    () =>
      props.context.orderedRoles.find(
        (r) => r.id == props.roleId,
      ) as ServerRole,
  );

  /* eslint-disable solid/reactivity */
  const editGroup = createFormGroup({
    name: createFormControl(role()?.name || ""),
    icon: createFormControl<string | File[] | null>(role()?.icon?.originalUrl),
    colour: createFormControl(role()?.colour || null),
    hoist: createFormControl(role()?.hoist == true),
  });
  /* eslint-enable solid/reactivity */

  function setName(name: string) {
    editGroup.controls.name.setValue(name);
    editGroup.controls.name.markDirty(true);
  }

  function selectColour(colour: string | null) {
    editGroup.controls.colour.setValue(colour);
    editGroup.controls.colour.markDirty(true);
  }

  function setHoist(hoist: boolean) {
    editGroup.controls.hoist.setValue(hoist);
    editGroup.controls.hoist.markDirty(true);
  }

  /** name must be 1-32 characters, as in the old text field */
  function nameValid() {
    const length = editGroup.controls.name.value.trim().length;
    return length >= 1 && length <= 32;
  }

  async function onSubmit() {
    const changes: API.DataEditRole = {
      remove: [],
    };

    if (editGroup.controls.name.isDirty) {
      changes.name = editGroup.controls.name.value.trim();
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

    if (editGroup.controls.hoist.isDirty) {
      changes.hoist = editGroup.controls.hoist.value;
    }

    if (editGroup.controls.colour.isDirty) {
      if (editGroup.controls.colour.value === null) {
        changes.remove!.push("Colour");
      } else {
        changes.colour = editGroup.controls.colour.value;
      }
    }

    await props.context.editRole(props.roleId, changes);
  }

  function onReset() {
    editGroup.controls.name.setValue(role()?.name || "");
    editGroup.controls.icon.setValue(role()?.icon?.originalUrl || null);
    editGroup.controls.hoist.setValue(role()?.hoist || false);
    editGroup.controls.colour.setValue(role()?.colour || null);
  }

  const submit = Form2.useSubmitHandler(editGroup, onSubmit, onReset);

  return (
    <>
      <form onSubmit={(event) => event.preventDefault()}>
        <FieldGrid>
          <Field label={<Trans>Title</Trans>}>
            <input
              class={textInput}
              name="name"
              minlength={1}
              maxlength={32}
              value={editGroup.controls.name.value}
              placeholder={t`Role Name`}
              onInput={(event) => setName(event.currentTarget.value)}
            />
          </Field>
          <FieldGroup label={<Trans>Colour</Trans>}>
            <ColourSwatches
              colour={editGroup.controls.colour.value}
              onChange={selectColour}
            />
          </FieldGroup>
        </FieldGrid>
        <Show when={editGroup.errors?.error}>
          <div class={errorText}>{err(editGroup.errors!.error)}</div>
        </Show>
      </form>

      <ChannelPermissionsEditor
        type="server_role"
        context={props.context}
        roleId={props.roleId}
        saveLabel={t`Save`}
        spanBar
        additionalActions={{
          isDirty: () => editGroup.isDirty,
          isPending: () => editGroup.isPending,
          canSave: () => Form2.canSubmit(editGroup) && nameValid(),
          save: () => submit(new Event("submit")),
          reset: () => Form2.reset(editGroup, onReset),
        }}
      >
        <SettingsSection list title={<Trans>Appearance</Trans>}>
          <SwitchRow
            title={<Trans>Hoist Role</Trans>}
            description={
              <Trans>
                Display users with this role separately in the member list
              </Trans>
            }
            checked={editGroup.controls.hoist.value}
            onChange={setHoist}
          />
          <div class={iconField}>
            <Form2.FileInput
              control={editGroup.controls.icon}
              accept="image/*"
              label={t`Role Icon`}
              imageJustify={false}
              maxSize={instance.limits().file_upload_size_limits["icons"]}
              process={cropProcess({
                ratio: 1,
                ratioLabel: t`Square`,
                openModal,
                allowModeToggle: false,
                dialogTitle: t`Crop Role Icon`,
              })}
            />
          </div>
        </SettingsSection>

        <div class={actions}>
          <button
            type="button"
            class={ghostButton}
            onClick={() => navigator.clipboard.writeText(`${props.roleId}`)}
          >
            <Symbol size={18}>content_copy</Symbol>
            <Trans>Copy role ID</Trans>
          </button>
          <button
            type="button"
            class={ghostButton}
            data-danger="true"
            onClick={() =>
              openModal({
                type: "delete_role",
                role: role(),
                cb: () => props.onDeleted?.(),
              })
            }
          >
            <Symbol size={18}>delete</Symbol>
            <Trans>Delete Role</Trans>
          </button>
        </div>
      </ChannelPermissionsEditor>
    </>
  );
}

const errorText = css({
  marginTop: "8px",
  fontSize: "12px",
  color: "var(--md-sys-color-error)",
});

const iconField = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  paddingTop: "12px",
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

const actions = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "8px",
  // line the button text up with the column edge
  marginInline: "-14px",
});
