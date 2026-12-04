import type { InviteLinkDto } from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { Check, ChevronDown, Copy } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { copyOrAlert } from "../lib/clipboard";
import { colors } from "../lib/style/colors";
import FormModal from "./forms/FormModal";
import Button, { ButtonColor } from "./system/Button";
import QrCodeCard from "./system/QrCodeCard";
import Text, { FontWeight } from "./system/Text";

const COPIED_FEEDBACK_MS = 2000;

type InviteLinkCardProps = {
  link: string | null;
  inviteLink: InviteLinkDto | undefined;
  loadFailed: boolean;
  onRetry: () => void;
  onPick: (communityId: number) => Promise<unknown>;
  picking: boolean;
};

export default function InviteLinkCard({
  link,
  inviteLink,
  loadFailed,
  onRetry,
  onPick,
  picking,
}: InviteLinkCardProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    if (!link || !(await copyOrAlert(link))) return;
    setCopied(true);
    AccessibilityInfo.announceForAccessibility(inviteLinkCopy.copied);
  };

  return (
    <View className="bg-white rounded-lg p-4 gap-4">
      <QrCodeCard
        value={link}
        size={220}
        caption={inviteLinkCopy.caption}
        emptyMessage={inviteLinkCopy.linkUnavailable}
      />
      {link && (
        <Button
          onPress={() => void handleCopy()}
          color={ButtonColor.Green}
          accessibilityLabel={
            copied ? inviteLinkCopy.copied : inviteLinkCopy.copy
          }
        >
          <View className="flex-row items-center gap-2">
            {copied ? (
              <Check size={18} color={colors.white} />
            ) : (
              <Copy size={18} color={colors.white} />
            )}
            <Text className="text-white" weight={FontWeight.Medium}>
              {copied ? inviteLinkCopy.copied : inviteLinkCopy.copy}
            </Text>
          </View>
        </Button>
      )}
      <InviteDestination
        inviteLink={inviteLink}
        loadFailed={loadFailed}
        onRetry={onRetry}
        onPick={onPick}
        picking={picking}
      />
    </View>
  );
}

function InviteDestination({
  inviteLink,
  loadFailed,
  onRetry,
  onPick,
  picking,
}: Omit<InviteLinkCardProps, "link">) {
  if (loadFailed) {
    return (
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-sm text-red-600">
          {inviteLinkCopy.destinationFailed}
        </Text>
        <Button onPress={onRetry} color={ButtonColor.Outline} title="Retry" />
      </View>
    );
  }
  if (!inviteLink) {
    return <ActivityIndicator color={colors.green} />;
  }
  const { destination, options } = inviteLink;
  return (
    <View className="gap-3">
      <Text className="text-base text-zinc-700 text-center">
        {destination
          ? inviteLinkCopy.joins(destination.name)
          : inviteLinkCopy.staffAssigned}
      </Text>
      {destination && options.length > 1 && (
        <GroupPicker
          destination={destination}
          options={options}
          onPick={onPick}
          picking={picking}
        />
      )}
    </View>
  );
}

function GroupPicker({
  destination,
  options,
  onPick,
  picking,
}: {
  destination: InviteLinkDto["options"][number];
  options: InviteLinkDto["options"];
  onPick: (communityId: number) => Promise<unknown>;
  picking: boolean;
}) {
  const [open, setOpen] = useState(false);

  const pick = async (communityId: number) => {
    setOpen(false);
    if (communityId === destination.id) return;
    try {
      await onPick(communityId);
    } catch {
      Alert.alert("Error", "Couldn't change the group your link fills.");
    }
  };

  return (
    <View className="gap-1">
      <Text className="text-sm text-zinc-700" weight={FontWeight.Medium}>
        {inviteLinkCopy.pickerLabel}
      </Text>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        disabled={picking}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={`${inviteLinkCopy.pickerLabel} ${destination.name}`}
        accessibilityState={{ disabled: picking, expanded: open }}
        className="w-full rounded-lg border border-zinc-200 bg-white flex-row items-center justify-between px-3 py-3"
      >
        <Text className="text-base text-zinc-900 flex-1" numberOfLines={1}>
          {destination.name}
        </Text>
        {picking ? (
          <ActivityIndicator size="small" color={colors.text.icon} />
        ) : (
          <ChevronDown size={18} color={colors.text.icon} />
        )}
      </TouchableOpacity>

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
                accessibilityState={{ selected }}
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
    </View>
  );
}
