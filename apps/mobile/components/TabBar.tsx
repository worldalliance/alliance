import { formatBadgeCount } from "@alliance/shared/lib/badgeCount";
import { useUnreadNotificationCount } from "@alliance/shared/lib/useNotificationsCache";
import { cn } from "@alliance/shared/styles/util";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { usePathname, useRouter } from "expo-router";
import { Bell, ListTodo, MessageSquare, Users } from "lucide-react-native";
import { useRef } from "react";
import {
  Animated,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isPathActive } from "../lib/isPathActive";
import { useMessagingUnread } from "../lib/messages";
import {
  Anchor,
  useReportChromeBottom,
  WalkthroughAnchor,
} from "../lib/onboarding/walkthrough";
import { colors } from "../lib/style/colors";
import { useTaskBadgeSync } from "../lib/taskBadge";
import GlassTabRow from "./GlassTabRow";
import Text, { FontWeight } from "./system/Text";

const tabs = [
  {
    href: "/" as const,
    icon: ListTodo,
    label: "Tasks",
    matchPaths: ["/", ""],
  },
  {
    href: "/notifications" as const,
    icon: Bell,
    label: "Notifications",
    matchPaths: ["/notifications"],
  },
  {
    href: "/messages" as const,
    icon: MessageSquare,
    label: "Messages",
    matchPaths: ["/messages"],
  },
  {
    href: "/groups" as const,
    icon: Users,
    label: "Groups",
    matchPaths: ["/groups"],
  },
] as const;
type TabPaths = (typeof tabs)[number]["href"];

/** On iOS 26+ the bar is Liquid Glass floating over the screen; `apps/AGENTS.md` says how screens clear it. */
export const floatingGlassTabBar =
  Platform.OS === "ios" && isLiquidGlassAvailable();

function AnimatedTabButton({
  selected,
  onPress,
  onPressIn,
  children,
}: {
  selected: boolean;
  onPress: () => void;
  onPressIn?: () => void;
  children: React.ReactNode;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateIn = () => {
    onPressIn?.();
    Animated.spring(scale, {
      toValue: 0.85,
      useNativeDriver: true,
      speed: 10,
      bounciness: 4,
    }).start();
  };

  const animateOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={animateIn}
      onPressOut={animateOut}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      className="items-center"
    >
      <Animated.View
        className={cn(
          "relative items-center gap-0.5",
          floatingGlassTabBar ? "py-1.5" : "pt-3 pb-1",
        )}
        style={{ transform: [{ scale }] }}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

export default function TabBar({
  pathname: shownPathname,
  onLayout,
}: {
  /** The page to show the bar for, where that isn't the app's own. */
  pathname?: string;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const { width: windowWidth } = useWindowDimensions();
  const compactTabBar = windowWidth <= 375;
  const iconSize = compactTabBar ? 22 : 26;

  const currentPathname = usePathname();
  const pathname = shownPathname ?? currentPathname;
  const reportChromeBottom = useReportChromeBottom();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const taskBadgeCount = useTaskBadgeSync();
  const unreadMessages = useMessagingUnread();
  const unreadNotifications = useUnreadNotificationCount();

  const tabBadgeCounts: Record<TabPaths, number> = {
    "/": taskBadgeCount ?? 0,
    "/notifications": unreadNotifications,
    "/messages": unreadMessages,
    "/groups": 0,
  };

  const activeIndex = tabs.findIndex((tab) =>
    isPathActive(pathname, tab.matchPaths),
  );
  const handleLayout = (event: LayoutChangeEvent) => {
    reportChromeBottom(event);
    onLayout?.(event);
  };

  const tabButtons = tabs.map((tab, index) => {
    const active = index === activeIndex;
    const Icon = tab.icon;
    const badgeCount = tabBadgeCounts[tab.href];
    const badgeBackgroundColor =
      tab.href === "/" ? colors.error : colors.text.icon;
    const badgeLabel = formatBadgeCount(badgeCount);
    const button = (
      <AnimatedTabButton
        selected={active}
        onPress={() => router.dismissTo(tab.href)}
        onPressIn={() => {
          impactAsync(ImpactFeedbackStyle.Light);
        }}
      >
        <Icon
          size={iconSize}
          color={active ? colors.green : "#000"}
          strokeWidth={active ? 2.5 : 2}
        />
        <Text
          className="text-2xs"
          style={{ color: active ? colors.green : colors.text.icon }}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
        {badgeLabel && (
          <View
            className={cn(
              "absolute rounded-full px-1 items-center justify-center",
              compactTabBar ? "ml-4 min-w-[18px] h-[18px]" : "ml-5 min-w-5 h-5",
              floatingGlassTabBar
                ? compactTabBar
                  ? "top-0"
                  : "top-0.5"
                : compactTabBar
                  ? "top-1.5"
                  : "top-2",
            )}
            style={{ backgroundColor: badgeBackgroundColor }}
          >
            <Text className="text-white text-2xs" weight={FontWeight.Semibold}>
              {badgeLabel}
            </Text>
          </View>
        )}
      </AnimatedTabButton>
    );

    // Only the Groups tab is ever pointed at, and wrapping every tab would
    // put a non-flexing view between the row and its buttons.
    return tab.href === "/groups" ? (
      <Anchor
        key={tab.href}
        name={WalkthroughAnchor.GroupsTab}
        className="flex-1"
      >
        {button}
      </Anchor>
    ) : (
      <View key={tab.href} className="flex-1">
        {button}
      </View>
    );
  });

  if (floatingGlassTabBar) {
    return (
      <View
        className="absolute inset-x-0 bottom-0 px-5 pt-2"
        pointerEvents="box-none"
        onLayout={handleLayout}
        style={{ paddingBottom: Math.max(insets.bottom - 14, 8) }}
      >
        <GlassTabRow activeIndex={activeIndex} tabCount={tabs.length}>
          {tabButtons}
        </GlassTabRow>
      </View>
    );
  }

  return (
    <View
      className="flex-row bg-white border-t border-zinc-100 px-2"
      accessibilityRole="tablist"
      onLayout={handleLayout}
      style={{
        paddingBottom: insets.bottom + (compactTabBar ? 10 : 0),
        borderTopColor: colors.borderLight,
      }}
    >
      {tabButtons}
    </View>
  );
}
