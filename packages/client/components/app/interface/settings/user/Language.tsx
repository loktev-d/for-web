import { Trans, useLingui } from "@lingui/solid/macro";

import { browserPreferredLanguage, Language, Languages } from "@revolt/i18n";
import { timeLocale } from "@revolt/i18n/dayjs";
import { useState } from "@revolt/state";

import {
  Field,
  FieldGrid,
  Hint,
  SelectField,
  SettingsPage,
  SettingsSection,
} from "./voice/controls";

const RE_LANG = /_/g;

/**
 * zz: "Language", laid out like the VoiceSettings mockup
 */
export function LanguageSettings() {
  const { locale } = useState();
  const { t, i18n } = useLingui();

  // user's system language goes on top
  const langIds = Object.keys(Languages) as Language[];
  const prefLang = browserPreferredLanguage();
  if (prefLang) {
    const prefIdx = langIds.findIndex(
      (id) => id.replace(RE_LANG, "-") === prefLang,
    );
    if (prefIdx !== -1) langIds.unshift(langIds.splice(prefIdx, 1)[0]);
  }

  const languages = langIds.map((id) => ({
    value: id,
    title: Languages[id].display + (Languages[id].verified ? " ✓" : ""),
  }));

  return (
    <SettingsPage>
      <SettingsSection title={<Trans>Language</Trans>}>
        <FieldGrid>
          <Field label={<Trans>Select your language</Trans>}>
            <SelectField
              value={i18n().locale as Language}
              options={languages}
              onChange={(id) => locale.switch(id)}
            />
          </Field>
        </FieldGrid>
        <Hint>
          <Trans>Help contribute to an existing or new language</Trans>
          {" · "}
          <a
            href="https://translate.stoat.chat/projects/revolt/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Trans>Contribute a language</Trans>
          </a>
        </Hint>
      </SettingsSection>

      <SettingsSection title={<Trans>Date and time</Trans>}>
        <FieldGrid>
          <Field label={<Trans>Date format</Trans>}>
            <SelectField
              value={timeLocale()[1].formats.L!}
              options={[
                {
                  value: "DD/MM/YYYY",
                  title: t`Traditional (DD/MM/YYYY)`,
                },
                {
                  value: "MM/DD/YYYY",
                  title: t`American (MM/DD/YYYY)`,
                },
                {
                  value: "YYYY-MM-DD",
                  title: t`ISO Standard (YYYY-MM-DD)`,
                },
              ]}
              onChange={(f) => locale.setDateFormat(f)}
            />
          </Field>
          <Field label={<Trans>Time format</Trans>}>
            <SelectField
              value={timeLocale()[1].formats.LT!}
              options={[
                { value: "HH:mm", title: t`24 hours` },
                { value: "h:mm A", title: t`12 hours` },
              ]}
              onChange={(f) => locale.setTimeFormat(f)}
            />
          </Field>
        </FieldGrid>
      </SettingsSection>
    </SettingsPage>
  );
}
