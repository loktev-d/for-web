import {
  For,
  JSX,
  Match,
  Switch,
  createEffect,
  createSignal,
  onMount,
} from "solid-js";

import { Trans } from "@lingui/solid/macro";
import type { API } from "@stoat/lib";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { CircularProgress, Dialog, DialogProps, Symbol } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm, DialogText } from "./_form";

/**
 * Modal to create an MFA ticket
 *
 * zz: redesigned: methods are choice tiles (as in CreateGroupOrServer),
 * the selected method gets one redesigned input
 */
export function MFAFlowModal(
  props: DialogProps & Modals & { type: "mfa_flow" },
) {
  const { showError } = useModals();

  // Keep track of available methods
  const [methods, setMethods] = createSignal<API.MFAMethod[] | undefined>(
    // eslint-disable-next-line solid/reactivity
    props.state === "unknown" ? props.available_methods : undefined,
  );

  // Current state of the modal
  const [selectedMethod, setSelected] = createSignal<API.MFAMethod>();

  // zz: one value for whichever method is selected, cleared on switching
  const [value, setValue] = createSignal("");
  const [pending, setPending] = createSignal(false);

  // Fetch available methods if they have not been provided.
  onMount(() => {
    if (!methods() && props.state === "known") {
      setMethods(props.mfa.availableMethods);
    }
  });

  // Always select first available method if only one available.
  createEffect(() => {
    const list = methods();
    if (list) {
      setSelected(list.find((entry) => entry !== "Recovery"));
    }
  });

  /**
   * Callback to generate a new ticket or send response back up the chain
   */
  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      const method = selectedMethod();
      if (!method) return;

      let mfa_response: API.MFAResponse;

      switch (method) {
        case "Password":
          mfa_response = { password: value() };
          break;
        case "Totp":
          mfa_response = { totp_code: value() };
          break;
        case "Recovery":
          mfa_response = { recovery_code: value() };
          break;
        default:
          return;
      }

      if (props.state === "known") {
        const ticket = await props.mfa.createTicket(mfa_response);
        props.callback(ticket);
      } else {
        props.callback(mfa_response);
      }

      props.onClose();
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  function onCancel() {
    props.callback();
    props.onClose();
  }

  function onBack() {
    if (methods()!.length === 1) {
      onCancel();
    } else {
      setSelected(undefined);

      // Clear form values
      setValue("");
    }
  }

  function canSubmit() {
    return !!value() && !pending();
  }

  const getActions = () => {
    if (selectedMethod()) {
      return [
        {
          text: (
            <Switch fallback={<Trans>Back</Trans>}>
              <Match when={methods()!.length === 1}>
                <Trans>Cancel</Trans>
              </Match>
            </Switch>
          ),
          onClick: () => {
            onBack();
            return false;
          },
        },
        {
          text: <Trans>Confirm</Trans>,
          onClick: () => {
            onSubmit();
            return false;
          },
          isDisabled: !canSubmit(),
        },
      ];
    }

    return [
      {
        text: <Trans>Cancel</Trans>,
        onClick: () => {
          onCancel();
          return false;
        },
      },
    ];
  };

  return (
    <Dialog
      show={props.show}
      onClose={() =>
        props.state === "unknown" || selectedMethod()
          ? undefined
          : props.onClose()
      }
      title={<Trans>Confirm action</Trans>}
      minWidth={440}
      actions={getActions()}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogText>
          <Switch
            fallback={
              <Trans>
                Please select a method to authenticate your request.
              </Trans>
            }
          >
            <Match when={selectedMethod()}>
              <Trans>
                Please confirm this action using the selected method.
              </Trans>
            </Match>
          </Switch>
        </DialogText>

        <Switch
          fallback={
            <div class={loading}>
              <CircularProgress />
            </div>
          }
        >
          <Match when={selectedMethod()}>
            <Switch>
              <Match when={selectedMethod() === "Password"}>
                <DialogField label={<Trans>Password</Trans>}>
                  <TextInput
                    name="password"
                    type="password"
                    autofocus
                    autocomplete="current-password"
                    value={value()}
                    onInput={(e) => setValue(e.currentTarget.value)}
                  />
                </DialogField>
              </Match>
              <Match when={selectedMethod() === "Totp"}>
                <DialogField label={<Trans>Authenticator App</Trans>}>
                  <TextInput
                    name="totp_code"
                    type="text"
                    autofocus
                    autocomplete="one-time-code"
                    inputmode="numeric"
                    placeholder="123456"
                    class={codeInput}
                    value={value()}
                    onInput={(e) => setValue(e.currentTarget.value)}
                  />
                </DialogField>
              </Match>
              <Match when={selectedMethod() === "Recovery"}>
                <DialogField label={<Trans>Recovery Code</Trans>}>
                  <TextInput
                    name="recovery_code"
                    type="text"
                    autofocus
                    autocomplete="off"
                    spellcheck={false}
                    class={codeInput}
                    value={value()}
                    onInput={(e) => setValue(e.currentTarget.value)}
                  />
                </DialogField>
              </Match>
            </Switch>
          </Match>
          <Match when={methods()}>
            <div class={list}>
              <For each={methods()}>
                {(method) => (
                  <MethodTile
                    icon={
                      method === "Password"
                        ? "password"
                        : method === "Totp"
                          ? "phonelink_lock"
                          : "key"
                    }
                    onClick={() => {
                      setSelected(method);
                      // Clear form values when switching methods
                      setValue("");
                    }}
                  >
                    <Switch>
                      <Match when={method === "Password"}>
                        <Trans>Password</Trans>
                      </Match>
                      <Match when={method === "Totp"}>
                        <Trans>Authenticator App</Trans>
                      </Match>
                      <Match when={method === "Recovery"}>
                        <Trans>Recovery Code</Trans>
                      </Match>
                    </Switch>
                  </MethodTile>
                )}
              </For>
            </div>
          </Match>
        </Switch>
      </DialogForm>
    </Dialog>
  );
}

/** one method, a CreateGroupOrServer tile without the description line */
function MethodTile(props: {
  icon: string;
  onClick: () => void;
  children: JSX.Element;
}) {
  return (
    <button type="button" class={tile} onClick={() => props.onClick()}>
      <span class={iconTile}>
        <Symbol size={20}>{props.icon}</Symbol>
      </span>
      <span class={tileTitle}>{props.children}</span>
      <Symbol size={20}>chevron_right</Symbol>
    </button>
  );
}

const loading = css({
  display: "grid",
  placeItems: "center",
  minHeight: "56px",
});

const list = css({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
});

const tile = css({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minHeight: "56px",
  padding: "8px 14px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  borderRadius: "12px",
  cursor: "pointer",
  textAlign: "left",
  fontFamily: "inherit",
  color: "var(--md-sys-color-outline)",
  background: "var(--md-sys-color-surface-container)",
  transition: "border-color var(--transitions-fast)",
  "&:hover": { borderColor: "#3a3d44" },
  "&:focus-visible": {
    outline: "2px solid var(--md-sys-color-primary)",
    outlineOffset: "2px",
  },
});

const iconTile = css({
  flexShrink: 0,
  width: "36px",
  height: "36px",
  display: "grid",
  placeItems: "center",
  borderRadius: "10px",
  color: "var(--md-sys-color-primary)",
  background: "#2a2416",
});

const tileTitle = css({
  flexGrow: 1,
  minWidth: 0,
  fontSize: "15px",
  fontWeight: 600,
  color: "var(--md-sys-color-on-surface)",
});

const codeInput = css({
  fontVariantNumeric: "tabular-nums",
  letterSpacing: "0.06em",
});
