import { Trash2 } from "lucide-react-native";
import { useCallback } from "react";
import { Alert, TouchableOpacity, View } from "react-native";
import { pickImageDataUri } from "../../lib/pickImageDataUri";
import { colors } from "../../lib/style/colors";
import ProfileImage from "../ProfileImage";
import Text, { FontWeight } from "../system/Text";

/** `photo` is a URL or data URI; `""` means none. */
export function GroupPhotoPicker({
  photo,
  onChange,
  disabled,
}: {
  photo: string;
  onChange: (photo: string) => void;
  disabled: boolean;
}) {
  const hasPhoto = photo.trim() !== "";

  const pick = useCallback(async () => {
    const picked = await pickImageDataUri();
    if (!picked.ok) {
      console.error("Failed to pick image", picked.error);
      Alert.alert("Upload failed", "Unable to select that photo.");
      return;
    }
    if (picked.value) onChange(picked.value.dataUri);
  }, [onChange]);

  return (
    <View className="flex-row items-center gap-4">
      <ProfileImage pfp={hasPhoto ? photo : null} size="larger" />
      <TouchableOpacity
        onPress={() => void pick()}
        disabled={disabled}
        accessibilityRole="button"
        className="py-2 px-3 rounded-lg border border-zinc-300 bg-white"
      >
        <Text className="text-sm text-zinc-800" weight={FontWeight.Medium}>
          {hasPhoto ? "Change photo" : "Add photo"}
        </Text>
      </TouchableOpacity>
      {hasPhoto && (
        <TouchableOpacity
          onPress={() => onChange("")}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Remove photo"
          className="p-2 rounded-lg border border-zinc-300 bg-white"
        >
          <Trash2 size={16} color={colors.text.icon} />
        </TouchableOpacity>
      )}
    </View>
  );
}
