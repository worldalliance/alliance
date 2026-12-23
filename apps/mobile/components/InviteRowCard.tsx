import type { LucideIcon } from "lucide-react-native";
import type { ComponentProps, ReactNode } from "react";
import { View } from "react-native";
import { colors } from "../lib/style/colors";
import Card from "./system/Card";

type InviteRowCardProps = Omit<ComponentProps<typeof Card>, "children"> & {
  leading: ReactNode;
  title: ReactNode;
  trailing?: ReactNode;
};

export default function InviteRowCard({
  leading,
  title,
  trailing,
  ...props
}: InviteRowCardProps) {
  return (
    <Card className="min-h-16 flex-row items-center gap-3 px-4 py-3" {...props}>
      {leading}
      <View className="min-w-0 flex-1">{title}</View>
      {trailing}
    </Card>
  );
}

export function InviteIconTile({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <View className="h-10 w-10 items-center justify-center rounded bg-green/10">
      <Icon size={24} color={colors.green} />
    </View>
  );
}
