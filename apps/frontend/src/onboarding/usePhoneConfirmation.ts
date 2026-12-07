import { OTP_CODE_LENGTH, OtpError } from "@alliance/common/otp";
import type { PendingPhoneCodeDto } from "@alliance/shared/client";
import {
  phoneCodeRefusalMessage,
  useSendPhoneCode,
  useVerifyPhoneCode,
} from "@alliance/shared/lib/usePhoneCode";
import { useState } from "react";
import { z } from "zod";
import type { PhoneCodeEntryProps } from "./PhoneCodeEntry";

const throttled = (error: unknown): boolean =>
  z.object({ error: z.literal(OtpError.Throttled) }).safeParse(error).success;

/**
 * Texts a code to the phone step's number and confirms it, which saves it to
 * the member as confirmed. A code that can't be sent, or too many wrong ones,
 * lets the member continue without a number.
 */
export function usePhoneConfirmation(params: {
  phoneNumber: string;
  onConfirmed: () => Promise<void>;
}) {
  const { phoneNumber, onConfirmed } = params;
  const sendCode = useSendPhoneCode();
  const verifyCode = useVerifyPhoneCode();
  const [pending, setPending] = useState<{
    phoneNumber: string;
    sent: PendingPhoneCodeDto;
  } | null>(null);
  const [code, setCode] = useState("");
  const [refused, setRefused] = useState(false);
  const [entering, setEntering] = useState(false);
  const busy = sendCode.isPending || verifyCode.isPending || entering;

  const send = (to: string) => {
    if (busy) return;
    verifyCode.reset();
    sendCode.mutate(to, {
      onSuccess: (sent) => {
        setCode("");
        setPending({ phoneNumber: to, sent });
      },
      onError: () => setRefused(true),
    });
  };

  const verify = (entered: string) => {
    if (busy || !pending || entered.length !== OTP_CODE_LENGTH) return;
    sendCode.reset();
    verifyCode.mutate(
      {
        phoneNumber: pending.phoneNumber,
        challengeToken: pending.sent.challengeToken,
        code: entered,
      },
      {
        onSuccess: async () => {
          setEntering(true);
          await onConfirmed();
          setEntering(false);
        },
        onError: (error) => {
          setCode("");
          if (throttled(error)) setRefused(true);
        },
      },
    );
  };

  const error = verifyCode.error ?? sendCode.error;
  const codeEntry: PhoneCodeEntryProps | null = pending && {
    phoneNumber: pending.phoneNumber,
    resendAvailableAt: pending.sent.resendAvailableAt,
    code,
    onCodeChange: (next) => {
      setCode(next);
      if (next.length > 0) verifyCode.reset();
    },
    onComplete: verify,
    error: error && phoneCodeRefusalMessage(error),
    busy,
    sending: sendCode.isPending,
    onResend: () => send(pending.phoneNumber),
    onChangeNumber: () => {
      setPending(null);
      setCode("");
      setRefused(false);
      sendCode.reset();
      verifyCode.reset();
    },
  };

  return {
    codeEntry,
    refused,
    busy,
    clearRefusal: () => setRefused(false),
    send: () => send(phoneNumber),
    verify: () => verify(code),
  };
}
