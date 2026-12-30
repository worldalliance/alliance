import type { InviteCode } from "@alliance/shared/lib/useInviteLink";
import { CardStyle } from "@alliance/shared/styles/card";
import BaseButton, {
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import Card from "@alliance/sharedweb/ui/Card";
import InviteLinkRow, { InviteRowText } from "./InviteLinkRow";

/** The ways into one group, as rows that stack when the open chat narrows the page. */
const GroupInviteCard = ({
  link,
  chatOpen,
  onInviteMember,
}: {
  link: InviteCode;
  /** The chat beside the page takes the room the QR code needs. */
  chatOpen: boolean;
  /** Only a leader can invite someone who has already joined the Alliance. */
  onInviteMember: (() => void) | undefined;
}) => {
  return (
    <section className="flex flex-col gap-y-2">
      <h2 className="text-xl font-semibold">Invite to this group</h2>
      <Card
        style={CardStyle.WhiteBorder}
        className="@container divide-y divide-zinc-200 p-0"
      >
        <InviteLinkRow
          link={link}
          title="Someone new to the Alliance"
          description="They join this group when they sign up with your link."
          showQrCode={!chatOpen}
        />
        {onInviteMember && (
          <div className="flex p-5">
            <InviteRowText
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
            </InviteRowText>
          </div>
        )}
      </Card>
    </section>
  );
};

export default GroupInviteCard;
