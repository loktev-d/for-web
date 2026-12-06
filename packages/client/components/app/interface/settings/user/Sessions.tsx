import {
  BiLogosAndroid,
  BiLogosApple,
  BiLogosWindows,
  BiRegularQuestionMark,
} from "solid-icons/bi";
import { FaBrandsLinux } from "solid-icons/fa";
import {
  Accessor,
  createMemo,
  For,
  Match,
  onMount,
  Show,
  Switch,
} from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { Session } from "@stoat/lib";
import { css } from "styled-system/css";

import { useClient } from "@revolt/client";
import { useModals } from "@revolt/modal";
import { CircularProgress, Time } from "@revolt/ui";

import {
  ActionButton,
  ButtonRow,
  Hint,
  ListRow,
  SettingsPage,
  SettingsSection,
} from "./voice/controls";

/**
 * zz: "Devices", laid out like the VoiceSettings mockup
 */
export function Sessions() {
  const client = useClient();
  onMount(() => client().sessions.fetch());

  /**
   * Sort the other sessions by created date
   */
  const otherSessions = createMemo(() =>
    client()
      .sessions.filter((session) => !session.current)
      .sort((a, b) => +b.createdAt - +a.createdAt),
  );

  return (
    <SettingsPage>
      <Switch fallback={<CircularProgress />}>
        <Match when={client().sessions.size()}>
          <ManageCurrentSession />
          <ListOtherSessions otherSessions={otherSessions} />
        </Match>
      </Switch>
    </SettingsPage>
  );
}

/**
 * Manage user's current session
 */
function ManageCurrentSession() {
  const client = useClient();
  const { openModal } = useModals();

  /**
   * Resolve current session
   */
  const currentSession = () => client().sessions.get(client().sessionId!);

  return (
    <SettingsSection list title={<Trans>This device</Trans>}>
      <ListRow
        icon={<SessionIcon session={currentSession()} />}
        title={<span class={capitalise}>{currentSession()?.name}</span>}
        description={<Trans>Current Session</Trans>}
        trailing={
          <ActionButton
            size="sm"
            disabled={!currentSession()}
            onClick={() =>
              openModal({
                type: "rename_session",
                session: currentSession()!,
              })
            }
          >
            <Trans>Rename</Trans>
          </ActionButton>
        }
      />
    </SettingsSection>
  );
}

/**
 * List other logged in sessions
 */
function ListOtherSessions(props: { otherSessions: Accessor<Session[]> }) {
  const { openModal, mfaFlow } = useModals();
  const client = useClient();

  return (
    <Show when={props.otherSessions().length}>
      <SettingsSection list title={<Trans>Other devices</Trans>}>
        <For each={props.otherSessions()}>
          {(session) => (
            <ListRow
              icon={<SessionIcon session={session} />}
              title={<span class={capitalise}>{session.name}</span>}
              description={
                <Trans>
                  Created <Time value={session.createdAt} format="relative" />
                </Trans>
              }
              trailing={
                <>
                  <ActionButton
                    size="sm"
                    variant="quiet"
                    onClick={() =>
                      openModal({
                        type: "rename_session",
                        session,
                      })
                    }
                  >
                    <Trans>Rename</Trans>
                  </ActionButton>
                  <ActionButton
                    size="sm"
                    onClick={() => {
                      (async () => {
                        const mfa = await client().account.mfa();
                        const ticket = await mfaFlow(mfa as never);
                        session.delete(ticket!);
                      })();
                    }}
                  >
                    <Trans>Log Out</Trans>
                  </ActionButton>
                </>
              }
            />
          )}
        </For>
        <div class={footer}>
          <ButtonRow>
            <ActionButton
              variant="danger"
              onClick={() =>
                openModal({
                  type: "sign_out_sessions",
                  client: client(),
                })
              }
            >
              <Trans>Log Out Other Sessions</Trans>
            </ActionButton>
          </ButtonRow>
          <Hint>
            <Trans>Logs you out of all sessions except this device.</Trans>
          </Hint>
        </div>
      </SettingsSection>
    </Show>
  );
}

/**
 * Capitalize session titles
 */
const capitalise = css({
  textTransform: "capitalize",
});

const footer = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  marginTop: "14px",
});

/**
 * Show icon for session
 */
function SessionIcon(props: { session?: Session }) {
  return (
    <Switch fallback={<BiRegularQuestionMark size={20} />}>
      <Match when={/linux/i.test(props.session?.name ?? "")}>
        <FaBrandsLinux size={20} />
      </Match>
      <Match when={/windows/i.test(props.session?.name ?? "")}>
        <BiLogosWindows size={20} />
      </Match>
      <Match when={/android/i.test(props.session?.name ?? "")}>
        <BiLogosAndroid size={20} />
      </Match>
      <Match when={/mac.*os|i(Pad)?os/i.test(props.session?.name ?? "")}>
        <BiLogosApple size={20} />
      </Match>
    </Switch>
  );
}
