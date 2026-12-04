import type { CommunityDto } from "@alliance/shared/client";
import { View } from "react-native";
import { useCreateGroup } from "../../lib/useCreateGroup";
import FormModal from "../forms/FormModal";
import Text from "../system/Text";
import { CreateGroupForm } from "./CreateGroupForm";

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

  const close = () => {
    reset();
    onClose();
  };

  const handleCreate = async () => {
    const result = await create();
    if (result.ok) onCreated(result.value);
  };

  return (
    <FormModal visible={visible} onClose={close}>
      {error ? (
        <View className="mb-3 p-3 bg-red-50 rounded-lg">
          <Text className="text-sm text-red-500" accessibilityRole="alert">
            {error}
          </Text>
        </View>
      ) : null}
      <CreateGroupForm
        newCommunity={newCommunity}
        setNewCommunity={setNewCommunity}
        requiresMaxCapacity={requiresMaxCapacity}
        onCreate={() => void handleCreate()}
        creating={creating}
        error={error}
        setError={setError}
      />
    </FormModal>
  );
}
