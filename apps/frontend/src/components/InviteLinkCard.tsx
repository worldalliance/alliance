import { withCount } from "@alliance/common/plural";
import type { InviteLinkDto } from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import {
  InviteChoiceKind,
  type useInviteLink,
} from "@alliance/shared/lib/useInviteLink";
import { CardStyle } from "@alliance/shared/styles/card";
import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import { AvatarProfile } from "@alliance/sharedweb/ui/Avatar";
import BaseButton, {
  BaseButtonSize,
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import Card from "@alliance/sharedweb/ui/Card";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import {
  ChevronsUpDown,
  type LucideIcon,
  UserCheck,
  Users,
} from "lucide-react";
import { type ReactNode, useId } from "react";
import { DESKTOP_QUERY } from "./InviteLinkParts";
import InviteLinkRow from "./InviteLinkRow";
import InviteShareCard from "./InviteShareCard";

type InviteLinkCardProps = {
  inviteLink: ReturnType<typeof useInviteLink>;
  acceptedCount: string;
};

const InviteLinkCard = ({ inviteLink, acceptedCount }: InviteLinkCardProps) => {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  return (
    <div className="flex flex-col gap-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card style={CardStyle.WhiteBorder} className="justify-center p-0">
          <Row
            leading={<IconTile icon={UserCheck} />}
            title={
              <div className="flex items-center justify-between lg:flex-col-reverse lg:items-start">
                <p className="text-zinc-600 lg:text-sm">Accepted invites</p>
                <p className="text-lg font-semibold text-black lg:leading-6">
                  {acceptedCount}
                </p>
              </div>
            }
          />
        </Card>
        <Card
          style={CardStyle.WhiteBorder}
          className="justify-center p-0 lg:order-first lg:col-span-2"
        >
          <DestinationRow inviteLink={inviteLink} />
        </Card>
      </div>
      {desktop ? (
        <Card style={CardStyle.WhiteBorder} className="@container p-0">
          <InviteLinkRow
            link={inviteLink.link}
            title={inviteLinkCopy.title}
            description={inviteLink.caption}
            showQrCode
          />
        </Card>
      ) : (
        <InviteShareCard link={inviteLink.link} caption={inviteLink.caption} />
      )}
    </div>
  );
};

const Row = ({
  leading,
  title,
  trailing,
}: {
  leading: ReactNode;
  title: ReactNode;
  trailing?: ReactNode;
}) => (
  <div className="flex min-h-16 items-center gap-x-3 px-4 py-3">
    <div className="shrink-0">{leading}</div>
    <div className="flex min-w-0 flex-1 flex-col">{title}</div>
    {trailing && <div className="shrink-0 text-right">{trailing}</div>}
  </div>
);

const IconTile = ({ icon: Icon }: { icon: LucideIcon }) => (
  <div className="flex size-10 items-center justify-center rounded bg-green/10 text-green">
    <Icon size={22} aria-hidden />
  </div>
);

const DestinationRow = ({
  inviteLink,
}: {
  inviteLink: ReturnType<typeof useInviteLink>;
}) => {
  const labelId = useId();
  const { choice, isError, isFetching, refetch } = inviteLink;
  const label = (
    <p id={labelId} className="text-sm text-zinc-500">
      {inviteLinkCopy.pickerLabel}
    </p>
  );

  if (isError) {
    return (
      <Row
        leading={<IconTile icon={Users} />}
        title={
          <>
            {label}
            <p className="text-red-600">{inviteLinkCopy.destinationFailed}</p>
          </>
        }
        trailing={
          <BaseButton
            variant={BaseButtonVariant.White}
            size={BaseButtonSize.Small}
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            Retry
          </BaseButton>
        }
      />
    );
  }
  if (!choice) {
    return (
      <Row
        leading={<IconTile icon={Users} />}
        title={label}
        trailing={<Spinner size="small" />}
      />
    );
  }
  if (choice.kind === InviteChoiceKind.Staff) {
    return (
      <Row
        leading={<IconTile icon={Users} />}
        title={
          <>
            {label}
            <p className="text-black">{inviteLinkCopy.noGroup}</p>
          </>
        }
      />
    );
  }
  const group = choice.kind === InviteChoiceKind.Group ? choice.group : null;
  return (
    <Row
      leading={
        group ? (
          <AvatarProfile
            pfp={group.photo}
            size="override"
            className="size-10"
            alt=""
          />
        ) : (
          <IconTile icon={Users} />
        )
      }
      title={
        <>
          {label}
          <GroupPicker
            labelId={labelId}
            group={group}
            inviteLink={inviteLink}
          />
        </>
      }
      trailing={
        group && (
          <p className="text-zinc-500">
            {withCount(group.memberCount, "member")}
          </p>
        )
      }
    />
  );
};

const NO_GROUP = "none";

const GroupPicker = ({
  labelId,
  group,
  inviteLink: { inviteLink, pick },
}: {
  labelId: string;
  group: InviteLinkDto["options"][number] | null;
  inviteLink: ReturnType<typeof useInviteLink>;
}) => (
  <div className="relative flex max-w-full items-center gap-x-1 self-start rounded text-black outline-green hover:text-zinc-700 has-focus-visible:outline-2">
    <span aria-hidden className="truncate font-medium">
      {group?.name ?? inviteLinkCopy.noGroup}
    </span>
    <ChevronsUpDown size={16} aria-hidden className="shrink-0 text-zinc-500" />
    {/* Invisible over the name, so the chevrons sit beside it rather than past the longest option. */}
    <select
      aria-labelledby={labelId}
      value={group?.id ?? NO_GROUP}
      onChange={({ target: { value } }) =>
        pick(value === NO_GROUP ? null : Number(value))
      }
      className="absolute inset-0 cursor-pointer appearance-none opacity-0 outline-hidden"
    >
      {inviteLink?.options.map((community) => (
        <option key={community.id} value={community.id}>
          {community.name}
        </option>
      ))}
      <option value={NO_GROUP}>{inviteLinkCopy.noGroup}</option>
    </select>
  </div>
);

export default InviteLinkCard;
