import { type PropsWithChildren } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface FormModalProps {
  visible: boolean;
  onClose: () => void;
  animationType?: "none" | "fade" | "slide";
  /** Off for a child that scrolls itself, such as a `FlatList`, which React
   * Native warns against nesting in a `ScrollView`. */
  scrollable?: boolean;
}

function FormModal({
  visible,
  onClose,
  animationType = "fade",
  scrollable = true,
  children,
}: PropsWithChildren<FormModalProps>) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // Keeps backdrop visible above a tall sheet, as web caps modals at 90vh.
  const top = Math.max(insets.top + 12, height * 0.1);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={animationType}
      onRequestClose={onClose}
    >
      {/* Backdrop */}
      <Pressable
        onPress={onClose}
        className="flex-1 bg-black/50 justify-end"
        style={{ paddingTop: top }}
      >
        <KeyboardAvoidingView
          behavior="padding"
          keyboardVerticalOffset={-50}
          style={{ maxHeight: height - top }}
        >
          {/* Prevent backdrop press from closing when tapping content */}
          <Pressable className="shrink" onPress={(e) => e.stopPropagation()}>
            <View className="shrink bg-white rounded-t-2xl px-5 pt-5 pb-15">
              {scrollable ? (
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  bounces={false}
                  showsVerticalScrollIndicator={false}
                >
                  {children}
                </ScrollView>
              ) : (
                children
              )}
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

export default FormModal;
