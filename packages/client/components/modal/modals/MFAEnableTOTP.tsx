import { createSignal } from "solid-js";
import { QRCodeSVG } from "solid-qr-code";

import { Trans } from "@lingui/solid/macro";
import { css } from "styled-system/css";

import { TextInput } from "@revolt/app/interface/settings/user/voice/controls";
import { Dialog, DialogProps } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { DialogField, DialogForm, DialogText } from "./_form";

/**
 * Modal to display QR code and secret key for MFA and accept the correct code
 *
 * zz: redesigned: QR on a centred white 156px tile, the secret in a
 * lowest-surface code block under it, then the code input
 */
export function MFAEnableTOTPModal(
  props: DialogProps & Modals & { type: "mfa_enable_totp" },
) {
  const { showError } = useModals();

  const [code, setCode] = createSignal("");
  const [pending, setPending] = createSignal(false);

  const canSubmit = () => !!code() && !pending();

  /**
   * Generate OTP URI
   */
  const uri = () =>
    `otpauth://totp/Stoat:${props.identifier}?secret=${props.secret}&issuer=Stoat`;

  async function onSubmit() {
    if (!canSubmit()) return;
    setPending(true);
    try {
      await props.callback(code().trim().replace(/\s/g, ""));
      props.onClose();
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      show={props.show}
      onClose={() => {
        props.callback();
        props.onClose();
      }}
      title={<Trans>Enable authenticator app</Trans>}
      minWidth={440}
      actions={[
        {
          text: <Trans>Cancel</Trans>,
          onClick() {
            props.reject?.("MFACancelled");
          },
        },
        {
          text: <Trans>Continue</Trans>,
          onClick() {
            onSubmit();
            return false;
          },
          isDisabled: !canSubmit(),
        },
      ]}
      isDisabled={pending()}
    >
      <DialogForm onSubmit={onSubmit}>
        <DialogText>
          <Trans>
            Please scan or use the token below in your authenticator app.
          </Trans>
        </DialogText>

        <div class={qrBlock}>
          <div class={qr}>
            <QRCodeSVG
              value={uri()}
              backgroundColor="white"
              foregroundColor="black"
              level="medium"
              height={140}
              width={140}
              backgroundAlpha={1}
              foregroundAlpha={1}
            />
          </div>
          <code class={secret}>{props.secret}</code>
        </div>

        <DialogField label={<Trans>Enter Code</Trans>}>
          <TextInput
            name="code"
            autofocus
            autocomplete="one-time-code"
            inputmode="numeric"
            required
            placeholder="123456"
            class={codeInput}
            value={code()}
            onInput={(e) => setCode(e.currentTarget.value)}
          />
        </DialogField>
      </DialogForm>
    </Dialog>
  );
}

const qrBlock = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "10px",
});

/** white quiet zone around the code, 156px, radius 8 like the inputs */
const qr = css({
  display: "grid",
  placeItems: "center",
  width: "156px",
  height: "156px",
  borderRadius: "8px",
  background: "white",
});

/** secret key, selectable in one click */
const secret = css({
  maxWidth: "100%",
  boxSizing: "border-box",
  padding: "8px 12px",
  borderRadius: "8px",
  border: "1px solid var(--md-sys-color-outline-variant)",
  background: "var(--md-sys-color-surface-container-lowest)",
  color: "var(--md-sys-color-on-surface)",
  fontFamily: "var(--fonts-monospace)",
  fontSize: "13px",
  letterSpacing: "0.04em",
  wordBreak: "break-all",
  textAlign: "center",
  userSelect: "all",
});

const codeInput = css({
  fontVariantNumeric: "tabular-nums",
  letterSpacing: "0.1em",
});
