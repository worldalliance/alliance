import type { CommunityDto } from "@alliance/shared/client";
import { X } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { colors } from "../../lib/style/colors";
import { useCreateGroup } from "../../lib/useCreateGroup";
import FormModal from "../forms/FormModal";
import Text, { FontWeight } from "../system/Text";
import { CreateGroupActions, CreateGroupForm } from "./CreateGroupForm";

export default function CreateGroupModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: (community: CommunityDto) => void;
}) {
  const {
    newCommunity,
    setNewCommunity,
    requiresMaxCapacity,
    error,
    setError,
    creating,
    create,
    reset,
  } = useCreateGroup();

  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollToEnd();
  }, [error]);

  const close = () => {
    reset();
    onClose();
  };

  const handleCreate = async () => {
    const result = await create();
    if (result.ok) onCreated(result.value);
  };

  return (
    <FormModal visible={visible} onClose={close} scrollable={false}>
      <View className="flex-row items-center justify-between mb-4">
        <Text
          className="text-lg text-zinc-900"
          weight={FontWeight.Semibold}
          accessibilityRole="header"
        >
          Create group
        </Text>
        <TouchableOpacity
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={8}
          className="p-1"
        >
          <X size={20} color={colors.text.icon} />
        </TouchableOpacity>
      </View>
      <ScrollView
        ref={scrollRef}
        className="shrink"
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 12 }}
      >
        <CreateGroupForm
          newCommunity={newCommunity}
          setNewCommunity={setNewCommunity}
          requiresMaxCapacity={requiresMaxCapacity}
          creating={creating}
          error={error}
          setError={setError}
        />
        {error ? (
          <View className="mt-3 p-3 bg-red-50 rounded-lg">
            <Text className="text-sm text-red-500" accessibilityRole="alert">
              {error}
            </Text>
          </View>
        ) : null}
      </ScrollView>
      <View className="pt-3 border-t border-zinc-100">
        <CreateGroupActions
          onCreate={() => void handleCreate()}
          onCancel={close}
          creating={creating}
          nameBlank={!newCommunity.name.trim()}
        />
      </View>
    </FormModal>
  );
}
