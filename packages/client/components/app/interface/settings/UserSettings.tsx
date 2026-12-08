import { Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { Server } from "@stoat/lib";
import { css } from "styled-system/css";

import { useClient, useClientLifecycle } from "@revolt/client";
import { useInstance } from "@revolt/instance";
import { useUser } from "@revolt/markdown/users";
import { useModals } from "@revolt/modal";

import pkg from "../../../../../../package.json";

import { SettingsConfiguration } from ".";
import { SidebarButton } from "./_layout/SidebarButton";
import { BackCard, UpdateCard } from "./user/_AccountCard";
import { MyAccount } from "./user/Account";
import AdvancedSettings from "./user/Advanced";
import { AppearanceMenu } from "./user/appearance";
import { MyBots, ViewBot } from "./user/bots";
import { Feedback } from "./user/Feedback";
import { LanguageSettings } from "./user/Language";
import Native from "./user/Native";
import Notifications from "./user/notifications/Notifications";
import OverlaySettings from "./user/Overlay";
import { EditProfile } from "./user/profile";
import { Sessions } from "./user/Sessions";
import { EditSubscription } from "./user/subscriptions";
import { VoiceSettings } from "./user/voice/VoiceSettings";

const Config: SettingsConfiguration<{ server: Server }> = {
  /**
   * Page titles
   * @param key
   */
  title(ctx, key) {
    if (key.startsWith("bots/")) {
      const user = useUser(key.substring(5));
      return user()!.username;
    }

    return ctx.entries
      .flatMap((category) => category.entries)
      .find((entry) => entry.id === key)?.title as string;
  },

  /**
   * Render the current client settings page
   */
  // we take care of the reactivity ourselves
  /* eslint-disable solid/reactivity */
  /* eslint-disable solid/components-return-once */
  render(props) {
    const id = props.page();
    const client = useClient();

    if (id?.startsWith("bots/")) {
      const bot = client().bots.get(id.substring("bots/".length))!;
      return <ViewBot bot={bot!} />;
    }

    switch (id) {
      case "account":
        return <MyAccount onClose={props.onClose} />;
      case "appearance":
        return <AppearanceMenu />;
      case "advanced":
        return <AdvancedSettings />;
      case "profile":
        return <EditProfile />;
      case "sessions":
        return <Sessions />;
      case "bots":
        return <MyBots />;
      case "language":
        return <LanguageSettings />;
      case "feedback":
        return <Feedback />;
      case "subscribe":
        return <EditSubscription />;
      case "native":
        return <Native />;
      case "voice":
        return <VoiceSettings />;
      case "overlay":
        return <OverlaySettings />;
      case "notifications":
        return <Notifications isDesktop={!!window.native} />;
      default:
        return null;
    }
  },
  /* eslint-enable solid/reactivity */
  /* eslint-enable solid/components-return-once */

  /**
   * Generate list of categories / entries for client settings
   * @returns List
   */
  list(_, onClose) {
    const { pop } = useModals();
    const { logout } = useClientLifecycle();
    const { limits, config } = useInstance();

    return {
      context: null!,
      prepend: (
        <>
          <BackCard onClose={onClose} />
          <UpdateCard />
        </>
      ),
      footer: (
        <>
          <SidebarButton
            class={logoutRow}
            noDrawer
            onClick={() => {
              pop();
              logout();
            }}
          >
            <Trans>Log Out</Trans>
          </SidebarButton>
          {/* zz: version line; links to our fork's source (AGPL) */}
          <a
            class={versionLine}
            href="https://github.com/loktev-d/for-web"
            target="_blank"
            rel="noopener noreferrer"
          >
            Stoyak {pkg.version}
            <Show when={window.native}>
              {" · "}desktop {window.native.versions.desktop()}
            </Show>
          </a>
          <Show when={config.features.legal_links}>
            {(links) => (
              <span class={versionLine}>
                <Show when={links().terms_of_service}>
                  <a
                    href={links().terms_of_service}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Trans>Terms</Trans>
                  </a>{" "}
                </Show>
                <Show when={links().privacy_policy}>
                  <a
                    href={links().privacy_policy}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Trans>Privacy</Trans>
                  </a>{" "}
                </Show>
                <Show when={links().guidelines}>
                  <a
                    href={links().guidelines}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Trans>Guidelines</Trans>
                  </a>
                </Show>
              </span>
            )}
          </Show>
        </>
      ),
      // zz: Settings mockup: "Account" and "App", text-only rows; the
      // upstream links (feedback, changelog, donate, premium) are gone
      entries: [
        {
          title: <Trans>Account</Trans>,
          entries: [
            {
              id: "profile",
              icon: null,
              title: <Trans>Profile</Trans>,
            },
            {
              id: "account",
              icon: null,
              title: <Trans>Sign-in & Security</Trans>,
            },
            {
              id: "sessions",
              icon: null,
              title: <Trans>Devices</Trans>,
            },
            {
              id: "bots",
              icon: null,
              title: <Trans>My Bots</Trans>,
            },
          ],
        },
        {
          title: <Trans>App</Trans>,
          entries: [
            {
              id: "voice",
              icon: null,
              title: limits().video ? (
                <Trans>Voice & Video</Trans>
              ) : (
                <Trans>Voice</Trans>
              ),
            },
            // zz: Stoyak 0.3.0 and newer
            {
              id: "overlay",
              hidden: !window.native?.overlay,
              icon: null,
              title: <Trans>Overlay</Trans>,
            },
            {
              id: "notifications",
              icon: null,
              title: <Trans>Notifications</Trans>,
            },
            {
              id: "appearance",
              icon: null,
              title: <Trans>Appearance</Trans>,
            },
            {
              id: "language",
              icon: null,
              title: <Trans>Language</Trans>,
            },
            {
              id: "native",
              hidden: !window.native,
              icon: null,
              title: <Trans>Desktop</Trans>,
            },
            {
              id: "advanced",
              icon: null,
              title: <Trans>Advanced</Trans>,
            },
          ],
        },
      ],
    };
  },
};

export default Config;

const logoutRow = css({
  color: "var(--md-sys-color-error) !important",
});

const versionLine = css({
  padding: "6px 10px 0",
  fontSize: "12px",
  color: "var(--md-sys-color-outline)",
  textDecoration: "none",
  userSelect: "text",
  "& a": { color: "inherit", textDecoration: "none" },
  "&:hover, & a:hover": { textDecoration: "underline" },
  "&:empty": { display: "none" },
});
