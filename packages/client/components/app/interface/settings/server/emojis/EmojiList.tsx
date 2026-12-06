import { createFormControl, createFormGroup } from "solid-forms";
import { For, Match, Show, Switch } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Server } from "@stoat/lib";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useError } from "@revolt/i18n";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { cropProcess } from "@revolt/modal/modals/CropProcess";
import { Avatar, CircularProgress, Form2, Symbol } from "@revolt/ui";

import {
  ActionButton,
  ButtonRow,
  Card,
  Field,
  Hint,
  IconAction,
  SettingsPage,
  SettingsSection,
  TextInput,
} from "../../user/voice/controls";
import { EntityRow, fieldLabel } from "../controls";

/**
 * Emoji list
 *
 * zz: upload card on top, then 52px rows with the 32px emoji
 */
export function EmojiList(props: { server: Server }) {
  const err = useError();
  const { t } = useLingui();
  const client = useClient();
  const { openModal } = useModals();
  const instance = useInstance();

  function isDisabled() {
    return props.server.emojis.length >= instance.globalLimits.server_emoji;
  }

  const editGroup = createFormGroup(
    {
      name: createFormControl("", { required: true }),
      file: createFormControl<string | File[] | null>(null, {
        required: true,
      }),
    },
    {
      disabled: isDisabled(),
    },
  );

  async function onSubmit() {
    const body = new FormData();
    body.append("file", editGroup.controls.file.value![0]);

    const [key, value] = client().authenticationHeader;
    const data: { id: string } = await fetch(`${instance.mediaUrl}/emojis`, {
      method: "POST",
      body,
      headers: {
        [key]: value,
      },
    }).then((res) => res.json());

    await props.server.createEmoji(data.id, {
      name: editGroup.controls.name.value,
    });
  }

  function onReset() {
    editGroup.controls.name.setValue("");
    editGroup.controls.file.setValue(null);
  }

  const submit = Form2.useSubmitHandler(editGroup, onSubmit, onReset);

  const emojis = () =>
    props.server.emojis.toSorted((b, a) => a.id.localeCompare(b.id));

  return (
    <SettingsPage>
      <form onSubmit={submit}>
        <Card>
          <div class={uploadLayout}>
            <div class={fieldLabel}>
              <span>
                <Trans>Emoji</Trans>
              </span>
              <Form2.FileInput
                control={editGroup.controls.file}
                accept="image/*"
                imageJustify={false}
                allowRemoval={false}
                hideErrors={true}
                maxSize={instance.limits().file_upload_size_limits["emojis"]}
                process={cropProcess({
                  ratio: 1,
                  ratioLabel: t`Square`,
                  openModal,
                  dialogTitle: t`Crop Emoji`,
                })}
              />
            </div>
            <div class={uploadFields}>
              <Field label={<Trans>Emoji Name</Trans>}>
                <TextInput
                  name="name"
                  minlength={1}
                  maxlength={32}
                  pattern="[a-z0-9_]{1,32}"
                  autocomplete="off"
                  required
                  disabled={editGroup.controls.name.isDisabled}
                  value={editGroup.controls.name.value}
                  onInput={(e) => {
                    editGroup.controls.name.setErrors(
                      e.currentTarget.checkValidity()
                        ? null
                        : { invalid: true },
                    );
                    editGroup.controls.name.setValue(e.currentTarget.value);
                    editGroup.controls.name.markDirty(true);
                  }}
                />
              </Field>
              <Hint>
                <Trans>Lowercase letters, numbers and underscores only.</Trans>
              </Hint>
              <ButtonRow>
                <ActionButton
                  type="submit"
                  variant="primary"
                  disabled={!Form2.canSubmit(editGroup)}
                >
                  <Trans>Create</Trans>
                </ActionButton>
                <Switch
                  fallback={
                    <span class={note}>
                      <Trans>
                        {instance.globalLimits.server_emoji -
                          props.server.emojis.length}{" "}
                        emoji slots remaining
                      </Trans>
                    </span>
                  }
                >
                  <Match when={editGroup.errors?.error}>
                    <span class={note} data-error>
                      {err(editGroup.errors!.error)}
                    </span>
                  </Match>
                  <Match when={editGroup.isPending}>
                    <CircularProgress />
                  </Match>
                </Switch>
              </ButtonRow>
            </div>
          </div>
        </Card>
      </form>

      <Show when={emojis().length}>
        <SettingsSection list title={<Trans>Emojis</Trans>}>
          <For each={emojis()}>
            {(emoji) => (
              <EntityRow
                media={
                  <button
                    type="button"
                    class={preview}
                    aria-label={`:${emoji.name}:`}
                    onClick={() => openModal({ type: "emoji_preview", emoji })}
                  >
                    <img src={emoji.url} alt={`:${emoji.name}:`} />
                  </button>
                }
                title={`:${emoji.name}:`}
                description={
                  <Show when={emoji.creator}>
                    <Avatar
                      size={14}
                      fallback={emoji.creator?.displayName}
                      src={emoji.creator?.animatedAvatarURL}
                    />
                    {emoji.creator?.displayName}
                  </Show>
                }
                trailing={
                  <>
                    <IconAction
                      label={t`Edit Emoji`}
                      onClick={() => openModal({ type: "edit_emoji", emoji })}
                    >
                      <Symbol size={18}>edit</Symbol>
                    </IconAction>
                    <IconAction
                      label={t`Delete Emoji`}
                      onClick={() => openModal({ type: "delete_emoji", emoji })}
                    >
                      <Symbol size={18}>delete</Symbol>
                    </IconAction>
                  </>
                }
              />
            )}
          </For>
        </SettingsSection>
      </Show>
    </SettingsPage>
  );
}

const uploadLayout = css({
  display: "flex",
  gap: "16px",
  alignItems: "flex-start",
  _phone: { flexDirection: "column", alignItems: "stretch" },
});

const uploadFields = css({
  display: "flex",
  flexDirection: "column",
  gap: "10px",
  flexGrow: 1,
  minWidth: 0,
});

const note = css({
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
  "&[data-error]": { color: "var(--md-sys-color-error)" },
});

// the emoji itself opens the preview
const preview = css({
  display: "flex",
  width: "32px",
  height: "32px",
  padding: 0,
  border: 0,
  borderRadius: "6px",
  background: "transparent",
  cursor: "pointer",
  "& > img": { width: "100%", height: "100%", objectFit: "contain" },
});
