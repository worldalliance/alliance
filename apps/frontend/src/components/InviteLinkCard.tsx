import { withCount } from "@alliance/common/plural";
import type { InviteLinkDto } from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import type { useInviteLink } from "@alliance/shared/lib/useInviteLink";
import { CardStyle } from "@alliance/shared/styles/card";
import { copyToClipboard } from "@alliance/sharedweb/lib/clipboard";
import { AvatarProfile } from "@alliance/sharedweb/ui/Avatar";
import BaseButton, {
  BaseButtonSize,
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import Card from "@alliance/sharedweb/ui/Card";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { useToast } from "@alliance/sharedweb/ui/ToastProvider";
import { milliseconds } from "date-fns";
import {
  Check,
  ChevronsUpDown,
  Copy,
  type LucideIcon,
  UserCheck,
  Users,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { type ReactNode, useEffect, useId, useState } from "react";

const COPIED_FEEDBACK_MS = milliseconds({ seconds: 2 });

type InviteLinkCardProps = {
  link: string | null;
  inviteLink: ReturnType<typeof useInviteLink>;
  acceptedCount: string;
  acceptedLabel: string;
};

const InviteLinkCard = ({
  link,
  inviteLink,
  acceptedCount,
  acceptedLabel,
}: InviteLinkCardProps) => (
  <div className="flex flex-col gap-y-4">
    <div className="grid gap-4 lg:grid-cols-3">
      <Card style={CardStyle.WhiteBorder} className="justify-center p-0">
        <Row
          leading={<IconTile icon={UserCheck} />}
          title={<p className="text-zinc-600">{acceptedLabel}</p>}
          trailing={
            <p className="text-lg font-semibold text-black">{acceptedCount}</p>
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
    <Card
      style={CardStyle.WhiteBorder}
      className="items-center gap-y-6 px-6 py-10 text-center"
    >
      {link ? (
        <ShareLink link={link} />
      ) : (
        <p className="text-zinc-500">{inviteLinkCopy.linkUnavailable}</p>
      )}
    </Card>
  </div>
);

const ShareLink = ({ link }: { link: string }) => {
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
        <p className="text-zinc-600">{inviteLinkCopy.caption}</p>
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
  const { inviteLink: data, isError, isFetching, refetch } = inviteLink;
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
  if (!data) {
    return (
      <Row
        leading={<IconTile icon={Users} />}
        title={label}
        trailing={<Spinner size="small" />}
      />
    );
  }
  const { destination, options } = data;
  if (!destination) {
    return (
      <Row
        leading={<IconTile icon={Users} />}
        title={
          <>
            {label}
            <p className="text-black">{inviteLinkCopy.staffAssignedShort}</p>
          </>
        }
      />
    );
  }
  return (
    <Row
      leading={
        <AvatarProfile
          pfp={destination.photo}
          size="override"
          className="size-10"
          alt=""
        />
      }
      title={
        <>
          {label}
          {options.length > 1 ? (
            <GroupPicker
              labelId={labelId}
              destination={destination}
              options={options}
              inviteLink={inviteLink}
            />
          ) : (
            <p className="truncate font-medium text-black">
              {destination.name}
            </p>
          )}
        </>
      }
      trailing={
        <p className="text-zinc-500">
          {withCount(destination.memberCount, "member")}
        </p>
      }
    />
  );
};

const GroupPicker = ({
  labelId,
  destination,
  options,
  inviteLink,
}: {
  labelId: string;
  destination: InviteLinkDto["options"][number];
  options: InviteLinkDto["options"];
  inviteLink: ReturnType<typeof useInviteLink>;
}) => {
  const { error: errorToast } = useToast();
  const { pickCommunity, isPicking } = inviteLink;

  const pick = async (communityId: number) => {
    try {
      await pickCommunity(communityId);
    } catch {
      errorToast(inviteLinkCopy.pickFailed);
    }
  };

  return (
    <div className="relative flex max-w-full items-center gap-x-1 self-start rounded text-black outline-green hover:text-zinc-700 has-focus-visible:outline-2">
      <span aria-hidden className="truncate font-medium">
        {destination.name}
      </span>
      <ChevronsUpDown
        size={16}
        aria-hidden
        className="shrink-0 text-zinc-500"
      />
      {/* Invisible over the name, so the chevrons sit beside it rather than past the longest option. */}
      <select
        aria-labelledby={labelId}
        value={destination.id}
        disabled={isPicking}
        onChange={(event) => void pick(Number(event.target.value))}
        className="absolute inset-0 cursor-pointer appearance-none opacity-0 outline-hidden"
      >
        {options.map((community) => (
          <option key={community.id} value={community.id}>
            {community.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default InviteLinkCard;
