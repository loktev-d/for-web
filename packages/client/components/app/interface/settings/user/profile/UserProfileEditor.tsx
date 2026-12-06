import {
  createFormControl,
  createFormGroup,
  IFormControl,
  IFormGroup,
} from "solid-forms";
import { createEffect, createSignal, JSX, on, Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { API, User, UserProfile } from "@stoat/lib";
import { useQueryClient } from "@tanstack/solid-query";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useInstance } from "@revolt/instance";
import { CircularProgress, Form2 } from "@revolt/ui";

import { useModals } from "@revolt/modal";
import { cropProcess } from "@revolt/modal/modals/CropProcess";
import { useSettingsNavigation } from "../../Settings";
import {
  ActionButton,
  ButtonRow,
  Field,
  FieldGrid,
  Hint,
  TextInput,
} from "../voice/controls";

type AttachedControl<T> = {
  name: string;
  value: T;
};

interface Props {
  user: User;
  profile?: UserProfile;
  attach?: AttachedControl<unknown>[];
  onSubmit?: (g: IFormGroup) => void;
  onReset?: (g: IFormGroup) => void;
  children?: (g: IFormGroup) => JSX.Element;
}

export function UserProfileEditor(props: Props) {
  const { t } = useLingui();
  const client = useClient();
  const queryClient = useQueryClient();
  const instance = useInstance();
  const { navigate } = useSettingsNavigation();
  const { openModal } = useModals();

  /* eslint-disable solid/reactivity */
  const editGroup = createFormGroup({
    displayName: createFormControl(props.user.displayName),
    // username: createFormControl(props.user.username),
    avatar: createFormControl<string | File[] | null>(
      props.user.animatedAvatarURL,
    ),
    pronouns: createFormControl<string>(props.user.pronouns),
    banner: createFormControl<string | File[] | null>(null),
    bio: createFormControl(""),
    ...(props.attach
      ? props.attach.reduce(
          (attached, toAttach) => ({
            [toAttach.name]: createFormControl(toAttach.value),
            ...attached,
          }),
          {},
        )
      : {}),
  });
  /* eslint-enable solid/reactivity */

  const [initialBio, setInitialBio] = createSignal<readonly [string]>();

  // once profile data is loaded, copy it into the form
  createEffect(
    on(
      () => props.profile,
      (profileData) => {
        if (profileData) {
          editGroup.controls.banner.setValue(
            profileData.animatedBannerURL || null,
          );

          editGroup.controls.bio.setValue(profileData.content || "");
          setInitialBio([profileData.content || ""]);
        }
      },
    ),
  );

  function onReset() {
    editGroup.controls.displayName.setValue(props.user.displayName);
    editGroup.controls.avatar.setValue(props.user.animatedAvatarURL);
    editGroup.controls.pronouns.setValue(props.user.pronouns || "");

    if (props.profile) {
      editGroup.controls.banner.setValue(
        props.profile.animatedBannerURL || null,
      );
      editGroup.controls.bio.setValue(props.profile.content || "");
      setInitialBio([props.profile.content || ""]);
    }

    if (props.onReset) {
      props.onReset(editGroup);
    }
  }

  async function onSubmit() {
    const changes: API.DataEditUser = {
      remove: [],
    };

    if (editGroup.controls.displayName.isDirty) {
      if (!editGroup.controls.displayName.value) {
        changes.remove!.push("DisplayName");
      } else {
        changes.display_name = editGroup.controls.displayName.value.trim();
      }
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

    if (editGroup.controls.pronouns.isDirty) {
      if (!editGroup.controls.pronouns.value) {
        changes.remove?.push("Pronouns");
      } else {
        changes.pronouns = editGroup.controls.pronouns.value.trim();
      }
    }

    if (editGroup.controls.bio.isDirty) {
      if (!editGroup.controls.bio.value) {
        changes.remove!.push("ProfileContent");
      } else {
        changes.profile ??= {};
        changes.profile.content = editGroup.controls.bio.value;
      }
    }

    let newBannerUrl: string | null = null;

    if (editGroup.controls.banner.isDirty) {
      if (!editGroup.controls.banner.value) {
        changes.remove!.push("ProfileBackground");
      } else if (Array.isArray(editGroup.controls.banner.value)) {
        changes.profile ??= {};
        changes.profile.background = await client().uploadFile(
          "backgrounds",
          editGroup.controls.banner.value[0],
          instance.mediaUrl,
        );

        newBannerUrl = `${instance.mediaUrl}/backgrounds/${changes.profile.background}`;
      } else {
        newBannerUrl = editGroup.controls.banner.value;
      }
    }

    await props.user.edit(changes);

    if (
      (editGroup.controls.banner.isDirty || editGroup.controls.bio.isDirty) &&
      props.profile
    ) {
      queryClient.setQueryData(["profile", props.user.id], {
        ...props.profile,
        animatedBannerURL: newBannerUrl,
        bannerURL: newBannerUrl,
        content: editGroup.controls.bio.value,
      });
    }

    if (props.onSubmit) {
      props.onSubmit(editGroup);
    }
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

  return (
    <form onSubmit={submit} class={form}>
      <FieldGrid>
        <Field label={<Trans>Display Name</Trans>}>
          <TextInput
            name="displayName"
            minlength={2}
            maxlength={32}
            value={editGroup.controls.displayName.value ?? ""}
            required={editGroup.controls.displayName.isRequired}
            disabled={editGroup.controls.displayName.isDisabled}
            onInput={onText(editGroup.controls.displayName)}
          />
        </Field>
        <Field label={<Trans>Pronouns</Trans>}>
          <TextInput
            name="pronouns"
            minlength={1}
            maxlength={24}
            value={editGroup.controls.pronouns.value ?? ""}
            required={editGroup.controls.pronouns.isRequired}
            disabled={editGroup.controls.pronouns.isDisabled}
            onInput={onText(editGroup.controls.pronouns)}
          />
        </Field>
      </FieldGrid>

      <FieldGrid>
        <div class={fileField}>
          <span>
            <Trans>Avatar</Trans>
          </span>
          <Form2.FileInput
            control={editGroup.controls.avatar}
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
        <div class={fileField}>
          <span>
            <Trans>Banner</Trans>
          </span>
          <Form2.FileInput
            control={editGroup.controls.banner}
            accept="image/*"
            imageAspect="232/100"
            imageRounded={false}
            imageJustify={false}
            maxSize={instance.limits().file_upload_size_limits["backgrounds"]}
            process={cropProcess({
              ratio: 232 / 100,
              ratioLabel: t`Banner`,
              openModal,
              dialogTitle: t`Crop Banner`,
            })}
          />
        </div>
      </FieldGrid>

      <div class={fileField}>
        <span>
          <Trans>Profile Bio</Trans>
        </span>
        <div class={bio}>
          <Form2.TextEditor
            initialValue={initialBio()}
            control={editGroup.controls.bio}
            placeholder={t`Something cool about me...`}
          />
        </div>
      </div>

      {props.children?.(editGroup)}

      <Show when={!props.user.bot}>
        <Hint>
          <Trans>Go to account settings to edit your username</Trans>
          {" · "}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              navigate("account");
            }}
          >
            <Trans>Sign-in & Security</Trans>
          </a>
        </Hint>
      </Show>

      <ButtonRow>
        <ActionButton
          type="submit"
          variant="primary"
          disabled={!Form2.canSubmit(editGroup) || !editGroup.isDirty}
        >
          <Trans>Save</Trans>
        </ActionButton>
        <ActionButton
          variant="quiet"
          disabled={!editGroup.isDirty}
          onClick={() => Form2.reset(editGroup, onReset)}
        >
          <Trans>Reset</Trans>
        </ActionButton>
        <Show when={editGroup.isPending}>
          <CircularProgress />
        </Show>
      </ButtonRow>
    </form>
  );
}

const form = css({
  display: "flex",
  flexDirection: "column",
  gap: "18px",
});

// same label look as Field: 13px, 6px above the control
const fileField = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
  fontSize: "13px",
  color: "var(--md-sys-color-on-surface-variant)",
});

// the editor box drawn as a 40px field that grows with the text
const bio = css({
  "& > div": {
    minHeight: "40px",
    boxSizing: "border-box",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid var(--md-sys-color-outline-variant)",
    background: "var(--md-sys-color-surface-container-lowest)",
    color: "var(--md-sys-color-on-surface)",
    fontSize: "14px",
  },
});
