import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import type { InviteCode } from "@alliance/shared/lib/useInviteLink";
import { CardStyle } from "@alliance/shared/styles/card";
import Card from "@alliance/sharedweb/ui/Card";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import {
  CopyLinkButton,
  InviteLinkError,
  InviteQrCode,
  inviteUrl,
} from "./InviteLinkParts";

const InviteShareCard = ({
  link,
  caption,
}: {
  link: InviteCode;
  caption: string;
}) => {
  if (link.code === null) {
    return (
      <Card
        style={CardStyle.WhiteBorder}
        className="min-h-[29rem] items-center justify-center gap-y-6 lg:min-h-54"
      >
        {link.isError ? <InviteLinkError link={link} /> : <Spinner />}
      </Card>
    );
  }
  const url = inviteUrl(link.code);
  return (
    <Card
      style={CardStyle.WhiteBorder}
      className="min-h-[29rem] items-center justify-center gap-6 px-6 py-10 text-center lg:min-h-54 lg:flex-row lg:items-stretch lg:gap-x-10 lg:p-6 lg:text-left"
    >
      <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:justify-between">
        <div className="flex max-w-md flex-col gap-y-2 lg:gap-y-1">
          <h2 className="text-title-small">{inviteLinkCopy.title}</h2>
          <p className="text-zinc-600">{caption}</p>
        </div>
        <div className="flex w-full max-w-md items-center gap-x-2 rounded-md border border-zinc-200 bg-zinc-50 py-1.5 pr-1.5 pl-4 lg:max-w-none">
          <p
            title={url}
            className="min-w-0 flex-1 select-all truncate text-left text-zinc-700"
          >
            {url}
          </p>
          <CopyLinkButton key={url} link={url} />
        </div>
      </div>
      <InviteQrCode link={url} className="size-[218px] p-4 lg:size-42 lg:p-3" />
    </Card>
  );
};

export default InviteShareCard;
