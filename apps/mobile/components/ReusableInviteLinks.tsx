import { withCount } from "@alliance/common/plural";
import type { CommunityDto, ShareUrlMineDto } from "@alliance/shared/client";
import {
  reusableInviteSettings,
  type InviteSettingsTarget,
} from "@alliance/shared/lib/inviteSettings";
import { inviteDestinationLabel } from "@alliance/shared/lib/inviteUtils";
import type { useReusableInvites } from "@alliance/shared/lib/useReusableInvites";
import { cn } from "@alliance/shared/styles/util";
import { ChevronRight } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Alert, Platform, Share, TouchableOpacity, View } from "react-native";
import { colors } from "../lib/style/colors";
import FormModal from "./forms/FormModal";
import InviteSettingsModal from "./InviteSettingsModal";
import Button, { ButtonColor, ButtonSize } from "./system/Button";
import Input from "./system/Input";
import Text, { FontWeight } from "./system/Text";

const REQUIRED_DELETE_TEXT = "DELETE";

export default function ReusableInviteLinks({
  reusableInvites,
  leaderCommunities,
}: {
  reusableInvites: ReturnType<typeof useReusableInvites>;
  leaderCommunities: CommunityDto[];
}) {
  const { links, isError, updateInvite, deleteInvite } = reusableInvites;
  const [openLinkId, setOpenLinkId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const handleShare = useCallback((link: ShareUrlMineDto) => {
    void Share.share(
      Platform.OS === "android"
        ? { message: link.url, title: "Alliance invite" }
        : { url: link.url, title: "Alliance invite" },
    );
  }, []);

  const openLink = links.find((link) => link.id === openLinkId) ?? null;
  const settingsTarget: InviteSettingsTarget | null = openLink && {
    ...reusableInviteSettings({ link: openLink, updateInvite }),
    // Closes settings first so the typed-DELETE modal is not stacked on it.
    onDelete: async () => {
      setOpenLinkId(null);
      handleDelete(openLink.id);
    },
  };

  const handleDelete = useCallback((id: string) => {
    setDeleteConfirmText("");
    setPendingDeleteId(id);
  }, []);

  const closeDeleteModal = useCallback(() => {
    setPendingDeleteId(null);
    setDeleteConfirmText("");
  }, []);

  const confirmDelete = useCallback(() => {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    closeDeleteModal();
    void deleteInvite(id).catch(() =>
      Alert.alert("Error", "Failed to delete invite link"),
    );
  }, [pendingDeleteId, deleteInvite, closeDeleteModal]);

  const deleteConfirmed = deleteConfirmText.trim() === REQUIRED_DELETE_TEXT;

  return (
    <View className="gap-4">
      {isError ? (
        <Text className="text-sm text-red-500">
          Failed to load invite links
        </Text>
      ) : (
        links.length > 0 && (
          <View className="bg-white rounded-lg overflow-hidden border border-zinc-100">
            {links.map((link) => (
              <InviteLinkRow
                key={link.id}
                link={link}
                destinationLabel={inviteDestinationLabel(link)}
                onShare={handleShare}
                onOpenSettings={setOpenLinkId}
              />
            ))}
          </View>
        )
      )}

      <InviteSettingsModal
        target={settingsTarget}
        leaderCommunities={leaderCommunities}
        onClose={() => setOpenLinkId(null)}
      />

      <FormModal visible={pendingDeleteId !== null} onClose={closeDeleteModal}>
        <View className="gap-4">
          <View className="gap-1">
            <Text
              className="text-lg text-zinc-900"
              weight={FontWeight.Semibold}
            >
              Delete invite link?
            </Text>
            <Text className="text-sm text-zinc-500">
              Anyone you&apos;ve already shared it with won&apos;t be able to
              use it. Type {REQUIRED_DELETE_TEXT} to confirm.
            </Text>
          </View>
          <Input
            placeholder={`Type ${REQUIRED_DELETE_TEXT} to confirm`}
            value={deleteConfirmText}
            onChangeText={setDeleteConfirmText}
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            containerClassName="gap-0"
          />
          <View className="flex-row gap-2">
            <Button
              onPress={closeDeleteModal}
              color={ButtonColor.White}
              title="Cancel"
              className="flex-1"
            />
            <Button
              onPress={confirmDelete}
              color={ButtonColor.Red}
              title="Delete"
              disabled={!deleteConfirmed}
              className="flex-1"
            />
          </View>
        </View>
      </FormModal>
    </View>
  );
}

type InviteLinkRowProps = {
  link: ShareUrlMineDto;
  destinationLabel: string;
  onShare: (link: ShareUrlMineDto) => void;
  onOpenSettings: (id: string) => void;
};

function InviteLinkRow({
  link,
  destinationLabel,
  onShare,
  onOpenSettings,
}: InviteLinkRowProps) {
  return (
    <TouchableOpacity
      onPress={() => onOpenSettings(link.id)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Settings for ${link.label || "this invite link"}`}
      className="border-b border-zinc-100 px-4 py-3 bg-white gap-2"
    >
      <View className="flex-row items-center gap-1.5">
        <Text
          className={cn(
            "flex-1 text-base",
            link.label ? "text-zinc-900" : "italic text-zinc-400",
          )}
          weight={FontWeight.Semibold}
          numberOfLines={1}
        >
          {link.label || (link.duplicate ? "Add a label" : "Primary invite")}
        </Text>
        {!link.duplicate && (
          <Text className="text-xs text-green" weight={FontWeight.Semibold}>
            Primary
          </Text>
        )}
        <ChevronRight size={18} color={colors.text.light} />
      </View>

      <Text className="text-xs text-zinc-400 font-mono" numberOfLines={1}>
        {link.url}
      </Text>
      <Text className="text-sm text-zinc-500">
        {withCount(link.signupCount, "use")} · {destinationLabel}
      </Text>

      <View className="flex-row items-center justify-end mt-1">
        <Button
          onPress={() => onShare(link)}
          color={ButtonColor.Outline}
          size={ButtonSize.Small}
          title="Share"
        />
      </View>
    </TouchableOpacity>
  );
}
