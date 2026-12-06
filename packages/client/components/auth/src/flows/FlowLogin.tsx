import { Match, Show, Switch } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import { useClientLifecycle } from "@revolt/client";
import { State, TransitionType } from "@revolt/client/Controller";
import { useError } from "@revolt/i18n";
import { useModals } from "@revolt/modal";
import { A, Navigate } from "@revolt/routing";
import { useState } from "@revolt/state";
import { Button, Row, Symbol, Text } from "@revolt/ui";

import { FlowTitle } from "./Flow";
import { Fields, Form } from "./Form";

/**
 * Flow for logging into an account
 */
export default function FlowLogin() {
  const state = useState();
  const modals = useModals();
  const error = useError();
  const { lifecycle, isLoggedIn, isError, login, selectUsername, logout } =
    useClientLifecycle();

  /**
   * Log into account
   * @param data Form Data
   */
  async function performLogin(data: FormData) {
    const email = data.get("email") as string;
    const password = data.get("password") as string;

    if (!email || !password) return false;
    return login({ email, password }, modals);
  }

  /**
   * Select a new username
   * @param data Form Data
   */
  async function select(data: FormData) {
    const username = data.get("username") as string;
    await selectUsername(username);
  }

  const invalSession = () =>
    (lifecycle.permanentError as { type: string })?.type === "InvalidSession";

  return (
    <>
      <Switch
        fallback={
          <>
            {/* zz: Login mockup */}
            <FlowTitle subtitle={<Trans>Welcome back.</Trans>}>
              <Trans>Sign in</Trans>
            </FlowTitle>
            <Form onSubmit={performLogin}>
              <Fields
                fields={[
                  "email",
                  {
                    field: "password",
                    aside: (
                      <A href="/login/reset">
                        <Trans>Forgot?</Trans>
                      </A>
                    ),
                  },
                ]}
              />
              <Button type="submit" size="md">
                <Trans>Log in</Trans>
              </Button>
            </Form>
            <p class="auth-footer">
              <Trans>No account?</Trans>{" "}
              <A href="/login/create">
                <Trans>Sign up with an invite</Trans>
              </A>
            </p>
          </>
        }
      >
        <Match when={isLoggedIn()}>
          <Navigate href={state.auth.popNextPath()} />
        </Match>
        <Match when={isError()}>
          <FlowTitle subtitle={error(lifecycle.permanentError)}>
            <Show
              when={invalSession()}
              fallback={<Trans>Something went wrong</Trans>}
            >
              <Trans>You've been logged out</Trans>
            </Show>
          </FlowTitle>

          <Show
            when={!invalSession()}
            fallback={
              <Button variant="filled" onPress={logout}>
                <Trans>Log in</Trans>
              </Button>
            }
          >
            <Button
              variant="filled"
              onPress={() =>
                lifecycle.transition({ type: TransitionType.Dismiss })
              }
            >
              <Trans>Try again</Trans>
            </Button>
            <Button variant="text" onPress={logout}>
              <Trans>Delete session</Trans>
            </Button>
          </Show>
        </Match>
        <Match when={lifecycle.state() === State.LoggingIn}>
          {/* the shared bubble shows the loading state */}
          <FlowTitle>
            <Trans>Logging you in…</Trans>
          </FlowTitle>
        </Match>
        <Match when={lifecycle.state() === State.Onboarding}>
          <FlowTitle>
            <Trans>Choose a username</Trans>
          </FlowTitle>

          <Text>
            <Trans>
              Pick a username that you want people to be able to find you by.
              This can be changed later in your user settings.
            </Trans>
          </Text>

          <Form onSubmit={select}>
            <Fields fields={["username"]} />
            <Row align justify>
              <Button
                variant="text"
                onPress={() =>
                  lifecycle.transition({
                    type: TransitionType.Cancel,
                  })
                }
              >
                <Symbol size={18}>arrow_back</Symbol> <Trans>Cancel</Trans>
              </Button>
              <Button type="submit" size="md">
                <Trans>Confirm</Trans>
              </Button>
            </Row>
          </Form>
        </Match>
      </Switch>
    </>
  );
}
