import { withCount } from "@alliance/common/plural";
import type { InviteLinkDto } from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { Check, ChevronsUpDown, Users } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { colors } from "../lib/style/colors";
import FormModal from "./forms/FormModal";
import InviteRowCard, { InviteIconTile } from "./InviteRowCard";
import ProfileImage from "./ProfileImage";
import Button, { ButtonColor, ButtonSize } from "./system/Button";
import Text, { FontWeight } from "./system/Text";

type Group = InviteLinkDto["options"][number];

type PickProps = {
  onPick: (communityId: number) => Promise<unknown>;
  picking: boolean;
};

export default function InviteDestinationCard({
  inviteLink,
  loadFailed,
  onRetry,
  onPick,
  picking,
}: PickProps & {
  inviteLink: InviteLinkDto | undefined;
  loadFailed: boolean;
  onRetry: () => void;
}) {
  if (loadFailed) {
    return (
      <InviteRowCard
        leading={<InviteIconTile icon={Users} />}
        title={
          <>
            <PickerLabel />
            <Text className="text-sm text-red-600">
              {inviteLinkCopy.destinationFailed}
            </Text>
          </>
        }
        trailing={
          <Button
            onPress={onRetry}
            color={ButtonColor.Outline}
            size={ButtonSize.Small}
            title="Retry"
          />
        }
      />
    );
  }
  if (!inviteLink) {
    return (
      <InviteRowCard
        leading={<InviteIconTile icon={Users} />}
        title={<PickerLabel />}
        trailing={<ActivityIndicator color={colors.green} />}
      />
    );
  }
  const { destination, options } = inviteLink;
  if (!destination) {
    return (
      <InviteRowCard
        leading={<InviteIconTile icon={Users} />}
        title={
          <>
            <PickerLabel />
            <Text className="text-base text-black">
              {inviteLinkCopy.staffAssignedShort}
            </Text>
          </>
        }
      />
    );
  }
  if (options.length > 1) {
    return (
      <GroupPicker
        destination={destination}
        options={options}
        onPick={onPick}
        picking={picking}
      />
    );
  }
  return (
    <InviteRowCard
      leading={<GroupPhoto group={destination} />}
      title={
        <>
          <PickerLabel />
          <GroupName group={destination} />
        </>
      }
      trailing={<MemberCount group={destination} />}
    />
  );
}

function PickerLabel() {
  return (
    <Text className="text-sm text-zinc-500">{inviteLinkCopy.pickerLabel}</Text>
  );
}

function GroupPhoto({ group }: { group: Group }) {
  return (
    <View className="h-10 w-10 items-center justify-center">
      <ProfileImage pfp={group.photo} />
    </View>
  );
}

function GroupName({ group }: { group: Group }) {
  return (
    <Text
      className="shrink text-base text-black"
      weight={FontWeight.Medium}
      numberOfLines={1}
    >
      {group.name}
    </Text>
  );
}

function MemberCount({ group }: { group: Group }) {
  return (
    <Text className="text-sm text-zinc-500">
      {withCount(group.memberCount, "member")}
    </Text>
  );
}

function GroupPicker({
  destination,
  options,
  onPick,
  picking,
}: PickProps & { destination: Group; options: Group[] }) {
  const [open, setOpen] = useState(false);

  const pick = async (communityId: number) => {
    setOpen(false);
    if (communityId === destination.id) return;
    try {
      await onPick(communityId);
    } catch {
      Alert.alert("Error", inviteLinkCopy.pickFailed);
    }
  };

  return (
    <>
      <InviteRowCard
        onPress={() => setOpen(true)}
        disabled={picking}
        accessibilityRole="button"
        accessibilityLabel={`${inviteLinkCopy.pickerLabel} ${destination.name}, ${withCount(destination.memberCount, "member")}`}
        accessibilityState={{ disabled: picking, expanded: open }}
        leading={<GroupPhoto group={destination} />}
        title={
          <>
            <PickerLabel />
            <View className="flex-row items-center gap-1">
              <GroupName group={destination} />
              <View className="shrink-0">
                {picking ? (
                  <ActivityIndicator size="small" color={colors.text.icon} />
                ) : (
                  <ChevronsUpDown size={16} color={colors.text.icon} />
                )}
              </View>
            </View>
          </>
        }
        trailing={<MemberCount group={destination} />}
      />

      <FormModal visible={open} onClose={() => setOpen(false)}>
        <Text
          className="text-lg text-zinc-900 mb-3"
          weight={FontWeight.Semibold}
          accessibilityRole="header"
        >
          {inviteLinkCopy.pickerTitle}
        </Text>
        <ScrollView className="max-h-72">
          {options.map((community) => {
            const selected = community.id === destination.id;
            return (
              <TouchableOpacity
                key={community.id}
                onPress={() => void pick(community.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                className="py-3 border-b border-zinc-100 flex-row items-center justify-between"
                activeOpacity={0.7}
              >
                <Text
                  className="text-base text-zinc-900 flex-1"
                  weight={selected ? FontWeight.Semibold : FontWeight.Regular}
                >
                  {community.name}
                </Text>
                {selected && <Check size={18} color={colors.green} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </FormModal>
    </>
  );
}
