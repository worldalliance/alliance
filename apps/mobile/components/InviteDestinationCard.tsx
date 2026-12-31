import { withCount } from "@alliance/common/plural";
import type { InviteLinkDto } from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import {
  InviteChoiceKind,
  type useInviteLink,
} from "@alliance/shared/lib/useInviteLink";
import { Check, ChevronsUpDown, Users } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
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

export default function InviteDestinationCard({
  inviteLink: { inviteLink, choice, isError, refetch, pick },
}: {
  inviteLink: ReturnType<typeof useInviteLink>;
}) {
  if (isError) {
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
            onPress={() => void refetch()}
            color={ButtonColor.Outline}
            size={ButtonSize.Small}
            title="Retry"
          />
        }
      />
    );
  }
  if (!inviteLink || !choice) {
    return (
      <InviteRowCard
        leading={<InviteIconTile icon={Users} />}
        title={<PickerLabel />}
        trailing={<ActivityIndicator color={colors.green} />}
      />
    );
  }
  if (choice.kind === InviteChoiceKind.Staff) {
    return (
      <InviteRowCard
        leading={<InviteIconTile icon={Users} />}
        title={
          <>
            <PickerLabel />
            <Text className="text-base text-black">
              {inviteLinkCopy.noGroup}
            </Text>
          </>
        }
      />
    );
  }
  if (inviteLink.options.length === 1) {
    return (
      <InviteRowCard
        leading={<GroupPhoto group={choice.group} />}
        title={
          <>
            <PickerLabel />
            <GroupName name={choice.group.name} />
          </>
        }
        trailing={<MemberCount group={choice.group} />}
      />
    );
  }
  return (
    <GroupPicker
      group={choice.group}
      options={inviteLink.options}
      onPick={pick}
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

function GroupName({ name }: { name: string }) {
  return (
    <Text
      className="shrink text-base text-black"
      weight={FontWeight.Medium}
      numberOfLines={1}
    >
      {name}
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
  group,
  options,
  onPick,
}: {
  group: Group;
  options: Group[];
  onPick: (communityId: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const choose = (communityId: number) => {
    setOpen(false);
    onPick(communityId);
  };

  return (
    <>
      <InviteRowCard
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={[
          `${inviteLinkCopy.pickerLabel} ${group.name}`,
          withCount(group.memberCount, "member"),
        ].join(", ")}
        accessibilityState={{ expanded: open }}
        leading={<GroupPhoto group={group} />}
        title={
          <>
            <PickerLabel />
            <View className="flex-row items-center gap-1">
              <GroupName name={group.name} />
              <View className="shrink-0">
                <ChevronsUpDown size={16} color={colors.text.icon} />
              </View>
            </View>
          </>
        }
        trailing={<MemberCount group={group} />}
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
          {options.map((option) => (
            <PickerOption
              key={option.id}
              name={option.name}
              selected={option.id === group.id}
              onPress={() => choose(option.id)}
            />
          ))}
        </ScrollView>
      </FormModal>
    </>
  );
}

function PickerOption({
  name,
  selected,
  onPress,
}: {
  name: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className="py-3 border-b border-zinc-100 flex-row items-center justify-between"
      activeOpacity={0.7}
    >
      <Text
        className="text-base text-zinc-900 flex-1"
        weight={selected ? FontWeight.Semibold : FontWeight.Regular}
      >
        {name}
      </Text>
      {selected && <Check size={18} color={colors.green} />}
    </TouchableOpacity>
  );
}
