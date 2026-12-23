import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { getInviteLandingUrl } from "@alliance/shared/lib/inviteUrls";
import type { InviteCode } from "@alliance/shared/lib/useInviteLink";
import { Check, Copy } from "lucide-react-native";
import { useEffect, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, View } from "react-native";
import { copyOrAlert } from "../lib/clipboard";
import { getSiteUrl } from "../lib/config";
import { colors } from "../lib/style/colors";
import LoadFailed from "./LoadFailed";
import Button, { ButtonColor } from "./system/Button";
import QrCodeCard from "./system/QrCodeCard";
import Text, { FontWeight } from "./system/Text";

const COPIED_FEEDBACK_MS = 2000;

export default function InviteLinkCard({
  link: { code, isError, isFetching, refetch },
  caption = inviteLinkCopy.caption,
}: {
  link: InviteCode;
  caption?: string;
}) {
  const url = code === null ? null : getInviteLandingUrl(getSiteUrl(), code);
  return (
    <View className="bg-white rounded-lg p-4 gap-4 min-h-96 justify-center">
      {url ? (
        // Keyed so "Link copied" never carries over to another group's link.
        <ShareLink key={url} link={url} caption={caption} />
      ) : isError ? (
        <LoadFailed
          message={inviteLinkCopy.linkFailed}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : (
        <ActivityIndicator size="large" color={colors.green} />
      )}
    </View>
  );
}

function ShareLink({ link, caption }: { link: string; caption: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    if (!(await copyOrAlert(link))) return;
    setCopied(true);
    AccessibilityInfo.announceForAccessibility(inviteLinkCopy.copied);
  };

  return (
    <>
      <QrCodeCard value={link} size={220} caption={caption} />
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
    </>
  );
}
