import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { getInviteLandingUrl } from "@alliance/shared/lib/inviteUrls";
import type { InviteCode } from "@alliance/shared/lib/useInviteLink";
import { cn } from "@alliance/shared/styles/util";
import { copyToClipboard } from "@alliance/sharedweb/lib/clipboard";
import { getInviteBaseUrl } from "@alliance/sharedweb/lib/config";
import BaseButton, {
  BaseButtonSize,
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import { useToast } from "@alliance/sharedweb/ui/ToastProvider";
import { milliseconds } from "date-fns";
import { Check, Copy } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";

const COPIED_FEEDBACK_MS = milliseconds({ seconds: 2 });

export const DESKTOP_QUERY = "(min-width: 1024px)";

export const inviteUrl = (code: string) =>
  getInviteLandingUrl(getInviteBaseUrl(), code);

/** Key it by link where the link can change, so "Link copied" never carries over. */
export const CopyLinkButton = ({ link }: { link: string }) => {
  const { error: errorToast } = useToast();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    if (!(await copyToClipboard(link))) {
      errorToast("Could not copy the link to the clipboard.");
      return;
    }
    setCopied(true);
  };

  return (
    <>
      <BaseButton
        variant={BaseButtonVariant.Green}
        size={BaseButtonSize.Medium}
        iconLeft={copied ? Check : Copy}
        onClick={() => void handleCopy()}
        className="shrink-0"
      >
        {copied ? inviteLinkCopy.copied : inviteLinkCopy.copy}
      </BaseButton>
      <span role="status" className="sr-only">
        {copied ? inviteLinkCopy.copied : ""}
      </span>
    </>
  );
};

export const InviteQrCode = ({
  link,
  className,
}: {
  link: string;
  className: string;
}) => (
  <div className={cn("shrink-0 rounded-md border border-zinc-200", className)}>
    <QRCodeSVG
      value={link}
      marginSize={0}
      title="QR code for your invite link"
      className="size-full"
    />
  </div>
);

export const InviteLinkError = ({
  link: { isFetching, refetch },
}: {
  link: InviteCode;
}) => (
  <>
    <p role="alert" className="text-red-600">
      {inviteLinkCopy.linkFailed}
    </p>
    <BaseButton
      variant={BaseButtonVariant.White}
      size={BaseButtonSize.Small}
      disabled={isFetching}
      onClick={() => void refetch()}
    >
      Retry
    </BaseButton>
  </>
);
