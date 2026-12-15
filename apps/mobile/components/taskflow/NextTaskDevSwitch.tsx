import { useNextTaskDevSwitch } from "@alliance/shared/lib/nextTaskDevSwitch";
import { cn } from "@alliance/shared/styles/util";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Pressable, View } from "react-native";
import Text from "../system/Text";

function Choice({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={cn(
        "h-7 min-w-7 items-center justify-center rounded-full px-2",
        on && "bg-white",
      )}
    >
      <Text className={cn("text-xs", on ? "text-zinc-900" : "text-white")}>
        {label}
      </Text>
    </Pressable>
  );
}

/** DEV-SWITCH(next-task): shows the screen with no next task, or replays the swipe hint. */
export default function NextTaskDevSwitch() {
  const devSwitch = useNextTaskDevSwitch(AsyncStorage);
  return (
    <View
      className="flex-row gap-1 rounded-full bg-zinc-900/80 p-1"
      // Keeps a tap between choices from closing the screen behind.
      onStartShouldSetResponder={() => true}
    >
      <Choice
        label="None"
        on={devSwitch.noNext}
        onPress={() => devSwitch.setNoNext(!devSwitch.noNext)}
      />
      <Choice label="Hint" on={false} onPress={devSwitch.replayHint} />
    </View>
  );
}
