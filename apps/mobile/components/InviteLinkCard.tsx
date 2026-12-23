import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { Check, Copy } from "lucide-react-native";
import { useEffect, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import { copyOrAlert } from "../lib/clipboard";
import { colors } from "../lib/style/colors";
import Button, { ButtonColor } from "./system/Button";
import QrCodeCard from "./system/QrCodeCard";
import Text, { FontWeight } from "./system/Text";

const COPIED_FEEDBACK_MS = 2000;

export default function InviteLinkCard({ link }: { link: string | null }) {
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
    </View>
  );
}
