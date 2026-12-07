import { OTP_CODE_LENGTH } from "@alliance/common/otp";
import { formatPhoneNumberForDisplay } from "@alliance/common/phone";
import { cn } from "@alliance/shared/styles/util";
import { OTPInput, REGEXP_ONLY_DIGITS, type SlotProps } from "input-otp";
import { useEffect, useId, useRef } from "react";
import { codeDigits, useSecondsUntil } from "../lib/otpCode";
import { useWebOtpCode } from "../lib/useWebOtpCode";

const TEXT_BUTTON =
  "font-medium text-zinc-700 underline underline-offset-2 aria-disabled:cursor-not-allowed aria-disabled:no-underline aria-disabled:opacity-60";

function Slot({ slot, invalid }: { slot: SlotProps; invalid: boolean }) {
  return (
    <div
      className={cn(
        "relative flex aspect-[5/6] min-w-0 flex-1 items-center justify-center rounded-lg bg-zinc-100 text-2xl font-semibold text-zinc-900 ring-1 ring-zinc-200 transition-shadow",
        slot.isActive && "ring-2 ring-[var(--ob-navy)]",
        invalid && "ring-red-500",
      )}
    >
      {slot.char}
      {slot.hasFakeCaret && (
        <span
          aria-hidden
          className="absolute h-7 w-px animate-pulse bg-zinc-900"
        />
      )}
    </div>
  );
}

export type PhoneCodeEntryProps = {
  phoneNumber: string;
  resendAvailableAt: string;
  code: string;
  onCodeChange: (code: string) => void;
  onComplete: (code: string) => void;
  error: string | null;
  busy: boolean;
  sending: boolean;
  onResend: () => void;
  onChangeNumber: () => void;
};

export function PhoneCodeEntry({
  phoneNumber,
  resendAvailableAt,
  code,
  onCodeChange,
  onComplete,
  error,
  busy,
  sending,
  onResend,
  onChangeNumber,
}: PhoneCodeEntryProps) {
  const input = useRef<HTMLInputElement>(null);
  const sentId = useId();
  const errorId = useId();
  const resendIn = useSecondsUntil(resendAvailableAt);
  const resendBlocked = resendIn > 0 || busy;
  useWebOtpCode({
    enabled: true,
    onCode: (texted) => {
      const digits = codeDigits(texted);
      onCodeChange(digits);
      if (digits.length === OTP_CODE_LENGTH) onComplete(digits);
    },
  });

  // Each new code, a resend included, and each refused one puts the member
  // back in the first box.
  useEffect(() => {
    input.current?.focus();
  }, [resendAvailableAt, error]);

  return (
    <div className="flex flex-col gap-4">
      <p id={sentId} className="text-zinc-700">
        Enter the code we sent to{" "}
        <span className="font-medium whitespace-nowrap text-zinc-900">
          {formatPhoneNumberForDisplay(phoneNumber)}
        </span>
        .
      </p>
      <OTPInput
        ref={input}
        maxLength={OTP_CODE_LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        pasteTransformer={codeDigits}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="Code"
        aria-invalid={error !== null}
        aria-describedby={[error && errorId, sentId].filter(Boolean).join(" ")}
        value={code}
        onChange={onCodeChange}
        onComplete={onComplete}
        containerClassName="flex gap-2"
        render={({ slots }) =>
          slots.map((slot, index) => (
            <Slot key={index} slot={slot} invalid={error !== null} />
          ))
        }
      />
      {error && (
        <p id={errorId} role="alert" className="font-medium text-red-600">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <button
          type="button"
          className={TEXT_BUTTON}
          aria-disabled={resendBlocked}
          onClick={() => {
            if (!resendBlocked) onResend();
          }}
        >
          {sending
            ? "Sending code…"
            : resendIn > 0
              ? `Send code again in ${resendIn}s`
              : "Send code again"}
        </button>
        <button type="button" className={TEXT_BUTTON} onClick={onChangeNumber}>
          Change number
        </button>
      </div>
    </div>
  );
}
