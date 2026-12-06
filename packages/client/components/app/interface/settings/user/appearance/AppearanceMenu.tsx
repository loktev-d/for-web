import { createSignal, For, Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { useUser } from "@revolt/client";
import {
  UNICODE_EMOJI_PACKS,
  UnicodeEmojiPacks,
} from "@revolt/markdown/emoji/UnicodeEmoji";
import { useModals } from "@revolt/modal";
import { useState } from "@revolt/state";
import { Avatar, MessageContainer, Symbol } from "@revolt/ui";
import {
  FONT_KEYS,
  FONTS,
  Fonts,
  MONOSPACE_FONT_KEYS,
  MONOSPACE_FONTS,
  MonospaceFonts,
} from "@revolt/ui/themes/fonts";

import {
  ChoiceGroup,
  Field,
  FieldGrid,
  FieldGroup,
  RangeField,
  SelectField,
  SettingsPage,
  SettingsSection,
  SwatchRow,
  SwitchRow,
} from "../voice/controls";

const ACCENTS = [
  "#FF5733",
  "#ffdc2f",
  "#9bf088",
  "#54ecc1",
  "#549bec",
  "#5470ec",
  "#8C5FD3",
];

const EMOJI_PACK_NAMES: Record<UnicodeEmojiPacks, string> = {
  "fluent-3d": "Fluent 3D",
  "fluent-color": "Fluent Color",
  "fluent-flat": "Fluent Flat",
  mutant: "Mutant Remix",
  noto: "Noto",
  openmoji: "OpenMoji",
  twemoji: "Twemoji",
} as Record<UnicodeEmojiPacks, string>;

/**
 * zz: "Appearance", laid out like the VoiceSettings mockup
 */
export function AppearanceMenu() {
  const user = useUser();
  const state = useState();
  const { t } = useLingui();
  const [pickerRef, setPickerRef] = createSignal<HTMLInputElement>();
  const { openModal } = useModals();

  function loadFonts() {
    for (const f in FONTS) FONTS[f as Fonts].load();
  }

  function loadMonoFonts() {
    for (const f in MONOSPACE_FONTS)
      MONOSPACE_FONTS[f as MonospaceFonts].load();
  }

  /** avatar corner radius as one of the presets, or custom */
  const avatarShape = () => {
    switch (state.theme.avatarRadius) {
      case 0:
        return "sharp";
      case 15:
        return "rounded";
      case 50:
        return "circular";
      default:
        return "custom";
    }
  };

  const avatarShapes = () => [
    { value: "sharp", radius: 0, title: t`Sharp` },
    { value: "rounded", radius: 15, title: t`Rounded` },
    { value: "circular", radius: 50, title: t`Circular` },
    {
      value: "custom",
      // the custom radius when one is set, otherwise something in between
      radius: avatarShape() === "custom" ? state.theme.avatarRadius : 30,
      title: t`Custom`,
    },
  ];

  return (
    <SettingsPage>
      <SettingsSection title={<Trans>Theme</Trans>}>
        <ChoiceGroup
          value={state.theme.preset}
          options={[
            {
              value: "stoyak",
              title: "Stoyak",
              description: <Trans>Dark graphite with an amber accent</Trans>,
            },
            {
              value: "you",
              title: <Trans>Material You</Trans>,
              description: <Trans>Your own colour, light or dark</Trans>,
            },
          ]}
          onChange={(preset) => state.theme.setPreset(preset)}
        />

        {/* zz: the Stoyak palette is dark only */}
        <Show when={state.theme.preset === "you"}>
          <ChoiceGroup
            columns={3}
            value={state.theme.mode}
            options={[
              { value: "light", title: <Trans>Light</Trans> },
              { value: "dark", title: <Trans>Dark</Trans> },
              { value: "system", title: <Trans>System</Trans> },
            ]}
            onChange={(mode) => state.theme.setMode(mode)}
          />

          <FieldGroup label={<Trans>Accent colour</Trans>}>
            <SwatchRow
              value={state.theme.m3Accent}
              colours={ACCENTS}
              onChange={(colour) => state.theme.setM3Accent(colour)}
            >
              <button
                type="button"
                class={pickerButton}
                aria-label={t`Custom colour`}
                title={t`Custom colour`}
                onClick={() => pickerRef()?.click()}
              >
                <Symbol size={18}>palette</Symbol>
              </button>
              <input
                ref={setPickerRef}
                type="color"
                class={hiddenInput}
                value={state.theme.m3Accent ?? "#ffffff"}
                onInput={(e) => state.theme.setM3Accent(e.currentTarget.value)}
              />
            </SwatchRow>
          </FieldGroup>

          <FieldGroup label={<Trans>Contrast</Trans>}>
            <ChoiceGroup
              columns={4}
              value={state.theme.m3Contrast.toFixed(1)}
              options={[
                { value: "-1.0", title: <Trans>Reduced</Trans> },
                { value: "0.0", title: <Trans>Normal</Trans> },
                { value: "0.5", title: <Trans>More Contrast</Trans> },
                { value: "1.0", title: <Trans>High Contrast</Trans> },
              ]}
              onChange={(v) => state.theme.setM3Contrast(Number(v))}
            />
          </FieldGroup>

          <FieldGroup label={<Trans>Palette</Trans>}>
            <ChoiceGroup
              columns={4}
              value={state.theme.m3Variant}
              options={[
                { value: "monochrome", title: <Trans>Monochrome</Trans> },
                { value: "neutral", title: <Trans>Neutral</Trans> },
                { value: "tonal_spot", title: <Trans>Tonal Spot</Trans> },
                { value: "fruit_salad", title: <Trans>Fruit Salad</Trans> },
              ]}
              onChange={(variant) => state.theme.setM3Variant(variant)}
            />
          </FieldGroup>
        </Show>
      </SettingsSection>

      <SettingsSection title={<Trans>Display & Text</Trans>}>
        <div class={preview}>
          <MessageContainer
            avatar={
              <Avatar
                size={36}
                src={user()?.animatedAvatarURL}
                fallback={user()?.displayName}
              />
            }
            timestamp={new Date()}
            username={user()?.displayName}
            pronouns={user()?.pronouns}
            isLink="hide"
          >
            Sphinx of black quartz, judge my vow
          </MessageContainer>
          <MessageContainer
            avatar={<Avatar size={36} fallback={"M"} />}
            timestamp={new Date()}
            username={"MysticPixie"}
            isLink="hide"
          >
            <code class={css({ fontFamily: `var(--fonts-monospace)` })}>
              The quick brown fox jumped over the lazy dog
            </code>
          </MessageContainer>
        </div>

        <FieldGrid>
          <Field label={<Trans>Message Size</Trans>}>
            <RangeField
              min={12}
              max={24}
              step={1}
              value={state.theme.messageSize}
              format={(v) => `${v}px`}
              onInput={(v) => (state.theme.messageSize = v)}
            />
          </Field>
          <Field label={<Trans>Message Group Spacing</Trans>}>
            <RangeField
              min={0}
              max={16}
              step={1}
              value={state.theme.messageGroupSpacing}
              format={(v) => `${v}px`}
              onInput={(v) => (state.theme.messageGroupSpacing = v)}
            />
          </Field>
          <Field label={<Trans>Interface Font</Trans>}>
            <div
              class={selectWrap}
              onPointerDown={loadFonts}
              onFocusIn={loadFonts}
            >
              <SelectField
                value={state.theme.interfaceFont}
                options={FONT_KEYS.map((key) => ({
                  value: key as Fonts,
                  title: key,
                }))}
                onChange={(font) => state.theme.setInterfaceFont(font)}
              />
            </div>
          </Field>
          <Field label={<Trans>Monospace Font</Trans>}>
            <div
              class={selectWrap}
              onPointerDown={loadMonoFonts}
              onFocusIn={loadMonoFonts}
            >
              <SelectField
                value={state.theme.monospaceFont}
                options={MONOSPACE_FONT_KEYS.map((key) => ({
                  value: key as MonospaceFonts,
                  title: key,
                }))}
                onChange={(font) => state.theme.setMonospaceFont(font)}
              />
            </div>
          </Field>
        </FieldGrid>

        <FieldGroup label={<Trans>Profile Picture shape</Trans>}>
          {/* zz: own picker, ChoiceGroup's compact 40px row squashed the corner icons */}
          <div
            role="radiogroup"
            aria-label={t`Profile Picture shape`}
            class={shapeGroup}
          >
            <For each={avatarShapes()}>
              {(option) => (
                <button
                  type="button"
                  role="radio"
                  class={shapeChoice}
                  aria-checked={avatarShape() === option.value}
                  onClick={() => {
                    if (option.value === "custom") {
                      openModal({ type: "avatar_radius" });
                    } else {
                      state.theme.avatarRadius = option.radius;
                    }
                  }}
                >
                  <span
                    class={shapePreview}
                    style={{
                      "border-radius": `${option.radius}%`,
                      "background-image": user()?.avatarURL
                        ? `url("${user()!.avatarURL}")`
                        : undefined,
                    }}
                  />
                  <span class={shapeLabel}>{option.title}</span>
                </button>
              )}
            </For>
          </div>
        </FieldGroup>

        <SwitchRow
          title={<Trans>Transparency effects</Trans>}
          description={
            <Trans>
              Enable transparency glass/blur effects (slow on older machines)
            </Trans>
          }
          checked={state.theme.blur}
          onChange={() => state.theme.toggleBlur()}
        />
      </SettingsSection>

      <SettingsSection list title={<Trans>Chat Input</Trans>}>
        <SwitchRow
          title={<Trans>Show send message button</Trans>}
          checked={!!state.settings.getValue("appearance:show_send_button")}
          onChange={(on) =>
            state.settings.setValue("appearance:show_send_button", on)
          }
        />
      </SettingsSection>

      {/* zz: hidden while only one pack (twemoji) is offered */}
      <Show when={UNICODE_EMOJI_PACKS.length > 1}>
        <SettingsSection title={<Trans>Emoji</Trans>}>
          <FieldGrid>
            <Field
              label={<Trans>Emoji Pack (affects your messages only)</Trans>}
            >
              <SelectField
                value={
                  state.settings.getValue(
                    "appearance:unicode_emoji",
                  ) as UnicodeEmojiPacks
                }
                options={UNICODE_EMOJI_PACKS.map((pack) => ({
                  value: pack,
                  title: EMOJI_PACK_NAMES[pack] ?? pack,
                }))}
                onChange={(pack) =>
                  state.settings.setValue(
                    "appearance:unicode_emoji",
                    pack as never,
                  )
                }
              />
            </Field>
          </FieldGrid>
        </SettingsSection>
      </Show>
    </SettingsPage>
  );
}

const preview = css({
  display: "flex",
  flexDirection: "column",
  gap: "var(--message-group-spacing)",
  height: "126px",
  overflow: "hidden",
  padding: "14px",
  boxSizing: "border-box",
  borderRadius: "12px",
  background: "var(--md-sys-color-surface-container-lowest)",
  border: "1px solid var(--md-sys-color-outline-variant)",
  _phone: { borderRadius: "14px" },
});

const shapeGroup = css({
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: "12px",
  _phone: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" },
});

// same frame as a ChoiceGroup option, with the shape on top
const shapeChoice = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "8px",
  minWidth: 0,
  padding: "14px 10px 12px",
  borderRadius: "12px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  background: "transparent",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "inherit",
  cursor: "pointer",
  "&:hover": { background: "var(--md-sys-color-surface-container)" },
  "&[aria-checked=true]": {
    borderColor: "var(--md-sys-color-primary)",
    background: "#2a2416",
  },
  // zz: phone: tiles like the ChoiceGroup options there
  _phone: {
    borderRadius: "14px",
    borderColor: "transparent",
    background: "var(--md-sys-color-surface-container-high)",
    "&:hover": { background: "var(--md-sys-color-surface-container-high)" },
    "&[aria-checked=true]": {
      borderColor: "var(--md-sys-color-primary)",
      background: "#2a2416",
    },
  },
});

const shapePreview = css({
  flex: "none",
  width: "40px",
  height: "40px",
  backgroundColor: "var(--md-sys-color-surface-container-highest)",
  backgroundSize: "cover",
  backgroundPosition: "center",
});

const shapeLabel = css({
  maxWidth: "100%",
  fontSize: "13px",
  fontWeight: 600,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const selectWrap = css({
  display: "flex",
  flexDirection: "column",
});

// the 28px dot of the swatch row, holding the custom colour picker
const pickerButton = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "28px",
  height: "28px",
  padding: 0,
  borderRadius: "50%",
  border: "1px dashed #3a3d44",
  background: "transparent",
  color: "var(--md-sys-color-on-surface-variant)",
  cursor: "pointer",
});

const hiddenInput = css({
  position: "absolute",
  opacity: 0,
  width: 0,
  height: 0,
  padding: 0,
  border: "none",
  pointerEvents: "none",
});
