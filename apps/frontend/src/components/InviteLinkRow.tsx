import type { InviteCode } from "@alliance/shared/lib/useInviteLink";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import type { ReactNode } from "react";
import {
  CopyLinkButton,
  InviteLinkError,
  InviteQrCode,
  inviteUrl,
} from "./InviteLinkParts";

/** Needs an `@container` around it. */
const InviteLinkRow = ({
  link,
  title,
  description,
  showQrCode,
}: {
  link: InviteCode;
  title: string;
  description: string;
  showQrCode: boolean;
}) => {
  if (link.code === null && link.isError) {
    return (
      <div className="flex items-center justify-between gap-x-4 p-5">
        <InviteLinkError link={link} />
      </div>
    );
  }
  const url = link.code === null ? null : inviteUrl(link.code);
  return (
    <div className="flex items-center gap-x-5 p-5">
      {showQrCode &&
        (url ? (
          <InviteQrCode link={url} className="size-28 p-2" />
        ) : (
          <div className="flex size-28 shrink-0 items-center justify-center rounded-md border border-zinc-200">
            <Spinner size="small" />
          </div>
        ))}
      <InviteRowText title={title} description={description}>
        {url && <CopyLinkButton key={url} link={url} />}
      </InviteRowText>
    </div>
  );
};

export const InviteRowText = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <div className="flex min-w-0 flex-1 flex-col items-start gap-3 @sm:flex-row @sm:items-center @sm:justify-between">
    <div className="min-w-0">
      <h3 className="font-medium text-black">{title}</h3>
      <p className="text-zinc-600">{description}</p>
    </div>
    {children}
  </div>
);

export default InviteLinkRow;
