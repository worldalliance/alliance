import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { getInviteLandingUrl } from "@alliance/shared/lib/inviteUrls";
import type { InviteCode } from "@alliance/shared/lib/useInviteLink";
import { CardStyle } from "@alliance/shared/styles/card";
import { copyToClipboard } from "@alliance/sharedweb/lib/clipboard";
import { getInviteBaseUrl } from "@alliance/sharedweb/lib/config";
import BaseButton, {
  BaseButtonSize,
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import Card from "@alliance/sharedweb/ui/Card";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { useToast } from "@alliance/sharedweb/ui/ToastProvider";
import { milliseconds } from "date-fns";
import { Check, Copy } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";

const COPIED_FEEDBACK_MS = milliseconds({ seconds: 2 });

const InviteShareCard = ({
  link: { code, isError, isFetching, refetch },
  caption = inviteLinkCopy.caption,
}: {
  link: InviteCode;
  caption?: string;
}) => {
  const url =
    code === null ? null : getInviteLandingUrl(getInviteBaseUrl(), code);
  return (
    <Card
      style={CardStyle.WhiteBorder}
      className="min-h-[29rem] items-center justify-center gap-y-6 px-6 py-10 text-center"
    >
      {url ? (
        // Keyed so "Link copied" never carries over to another group's link.
        <ShareLink key={url} link={url} caption={caption} />
      ) : isError ? (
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
      ) : (
        <Spinner />
      )}
    </Card>
  );
};

const ShareLink = ({ link, caption }: { link: string; caption: string }) => {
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
      <div className="flex max-w-md flex-col gap-y-2">
        <h2 className="text-title-small">{inviteLinkCopy.title}</h2>
        <p className="text-zinc-600">{caption}</p>
      </div>
      <div className="flex w-full max-w-md items-center gap-x-2 rounded-md border border-zinc-200 bg-zinc-50 py-1.5 pr-1.5 pl-4">
        <p
          title={link}
          className="min-w-0 flex-1 select-all truncate text-left text-zinc-700"
        >
          {link}
        </p>
        <BaseButton
          variant={BaseButtonVariant.Green}
          size={BaseButtonSize.Medium}
          iconLeft={copied ? Check : Copy}
          onClick={() => void handleCopy()}
          className="shrink-0"
        >
          {copied ? inviteLinkCopy.copied : inviteLinkCopy.copy}
        </BaseButton>
      </div>
      <div className="rounded-md border border-zinc-200 p-4">
        <QRCodeSVG
          value={link}
          size={184}
          marginSize={0}
          title="QR code for your invite link"
        />
      </div>
      <p role="status" className="sr-only">
        {copied ? inviteLinkCopy.copied : ""}
      </p>
    </>
  );
};

export default InviteShareCard;
