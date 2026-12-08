import PhoneNumberInputWithCountry from "@alliance/sharedweb/forms/PhoneNumberInputWithCountry";
import { useId } from "react";
import { riseStyle, StepHeadline, StepNote } from "./chrome";
import { PhoneCodeEntry, type PhoneCodeEntryProps } from "./PhoneCodeEntry";

export const PHONE_HEADLINE = "Enter your phone number.";

const PHONE_NOTE =
  "We’ll text you when a new task is assigned. You can change your notification settings later.";

export const PHONE_REFUSED =
  "We can’t accept this number at this time. Enter a different one, or add it later.";

export const PHONE_SKIP_LABEL = "Add my number later";

export function PhoneStep({
  phoneNumber,
  onPhoneNumberChange,
  refused,
  codeEntry,
  onLogOut,
}: {
  phoneNumber: string;
  onPhoneNumberChange: (phoneNumber: string) => void;
  refused: boolean;
  /** Present once a code has gone to `phoneNumber`. */
  codeEntry: PhoneCodeEntryProps | null;
  onLogOut?: () => void;
}) {
  const labelId = useId();
  return (
    <>
      <div className="flex flex-col gap-[clamp(0.4rem,1.2vh,0.85rem)]">
        <StepHeadline index={1}>{PHONE_HEADLINE}</StepHeadline>
        <StepNote index={2}>{PHONE_NOTE}</StepNote>
      </div>
      <div
        className="ob-rise mx-auto flex w-full max-w-md flex-col gap-2 rounded-xl bg-white p-5"
        style={riseStyle(3)}
      >
        {codeEntry ? (
          <PhoneCodeEntry {...codeEntry} />
        ) : (
          <>
            <span id={labelId} className="sr-only">
              Phone number
            </span>
            <PhoneNumberInputWithCountry
              labelId={labelId}
              value={phoneNumber}
              onChange={onPhoneNumberChange}
            />
            {refused && (
              <p className="font-medium text-red-600" role="alert">
                {PHONE_REFUSED}
              </p>
            )}
          </>
        )}
      </div>
      {onLogOut && (
        <button
          type="button"
          onClick={onLogOut}
          className="ob-rise mx-auto text-[length:var(--ob-body)] text-white underline"
          style={riseStyle(4)}
        >
          Log out
        </button>
      )}
    </>
  );
}
