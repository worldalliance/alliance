import type { InviteCode } from "@alliance/shared/lib/useInviteLink";
import { CardStyle } from "@alliance/shared/styles/card";
import BaseButton, {
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import Card from "@alliance/sharedweb/ui/Card";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import type { ReactNode } from "react";
import {
  CopyLinkButton,
  InviteLinkError,
  InviteQrCode,
  inviteUrl,
} from "./InviteLinkParts";

/** The ways into one group, as rows that stack when the open chat narrows the page. */
const GroupInviteCard = ({
  link,
  onInviteMember,
}: {
  link: InviteCode;
  /** Only a leader can invite someone who has already joined the Alliance. */
  onInviteMember: (() => void) | undefined;
}) => {
  const url = link.code === null ? null : inviteUrl(link.code);
  return (
    <section className="flex flex-col gap-y-2">
      <h2 className="text-xl font-semibold">Invite to this group</h2>
      <Card
        style={CardStyle.WhiteBorder}
        className="@container divide-y divide-zinc-200 p-0"
      >
        {link.isError && url === null ? (
          <div className="flex items-center justify-between gap-x-4 p-5">
            <InviteLinkError link={link} />
          </div>
        ) : (
          <div className="flex items-center gap-x-5 p-5">
            {url ? (
              <InviteQrCode link={url} className="size-28 p-2" />
            ) : (
              <div className="flex size-28 shrink-0 items-center justify-center rounded-md border border-zinc-200">
                <Spinner size="small" />
              </div>
            )}
            <InviteRow
              title="Someone new to the Alliance"
              description="They join this group when they sign up with your link."
            >
              {url && <CopyLinkButton link={url} />}
            </InviteRow>
          </div>
        )}
        {onInviteMember && (
          <div className="flex p-5">
            <InviteRow
              title="Someone already in the Alliance"
              description="They get an invite to join this group."
            >
              <BaseButton
                variant={BaseButtonVariant.Grey}
                onClick={onInviteMember}
                className="shrink-0"
              >
                Invite a current member
              </BaseButton>
            </InviteRow>
          </div>
        )}
      </Card>
    </section>
  );
};

const InviteRow = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <div className="flex min-w-0 flex-1 flex-col items-start gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
    <div>
      <h3 className="font-medium text-black">{title}</h3>
      <p className="text-zinc-600">{description}</p>
    </div>
    {children}
  </div>
);

export default GroupInviteCard;
