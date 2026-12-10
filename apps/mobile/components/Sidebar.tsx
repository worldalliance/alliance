import { RoutePath, usePathname, useRouter } from "expo-router";
import {
  BookText,
  FileText,
  Globe,
  Layers,
  QrCode,
  Search,
  Settings,
  User,
  UserPlus,
  X,
} from "lucide-react-native";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppDrawer } from "../lib/AppDrawerContext";
import { isPathActive } from "../lib/isPathActive";
import { Anchor, WalkthroughAnchor } from "../lib/onboarding/walkthrough";
import { colors } from "../lib/style/colors";
import Text, { FontFamily, FontWeight } from "./system/Text";

type NavItem = {
  name: string;
  href: RoutePath;
  icon: React.ElementType;
  matchPaths: string[];
};

const navItems: NavItem[] = [
  {
    name: "Projects",
    href: "/actions",
    icon: Layers,
    matchPaths: ["/actions", "/action"],
  },
  {
    name: "Search",
    href: "/search",
    icon: Search,
    matchPaths: ["/search"],
  },
  { name: "Activity", href: "/feed", icon: Globe, matchPaths: ["/feed"] },
  {
    name: "Invites",
    href: "/invites",
    icon: UserPlus,
    matchPaths: ["/invites"],
  },
  {
    name: "Profile",
    href: "/profile",
    icon: User,
    matchPaths: ["/profile"],
  },
  {
    name: "Membership",
    href: "/membership",
    icon: FileText,
    matchPaths: ["/membership", "/contract"],
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
    matchPaths: ["/settings"],
  },
  {
    name: "Information",
    href: "/information",
    icon: BookText,
    matchPaths: ["/information"],
  },
];

export default function Sidebar() {
  const { closeDrawer, isPermanent } = useAppDrawer();
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleNavigate = (href: RoutePath) => {
    closeDrawer();
    router.replace(href);
  };

  return (
    <ScrollView
      contentContainerStyle={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom + 16,
      }}
      style={{ backgroundColor: colors.grey[0] }}
    >
      <View>
        {/* 50px is SimplePageTitle's row height, so these icons sit level with
            the menu button that opens the drawer. */}
        <View className="h-[50px] flex-row items-center justify-between pl-5 pr-4">
          <TouchableOpacity
            onPress={() => handleNavigate("/invites")}
            className="p-1"
            accessibilityRole="button"
            accessibilityLabel="Invites"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <QrCode size={26} color={colors.text.icon} />
          </TouchableOpacity>
          {!isPermanent && (
            <TouchableOpacity
              onPress={closeDrawer}
              className="p-2"
              accessibilityRole="button"
              accessibilityLabel="Close menu"
            >
              <X size={24} color={colors.text.icon} />
            </TouchableOpacity>
          )}
        </View>

        <View className="px-6 mt-3 mb-8">
          <TouchableOpacity onPress={() => handleNavigate("/")}>
            <Text
              family={FontFamily.Logotype}
              className="text-xl tracking-[0.02em]"
            >
              The Alliance
            </Text>
          </TouchableOpacity>
        </View>

        <View className="px-4">
          {navItems.map((item) => {
            const active = isPathActive(pathname, item.matchPaths);
            const Icon = item.icon;
            const row = (
              <TouchableOpacity
                onPress={() => handleNavigate(item.href)}
                className="flex-row items-center px-3 py-2.5 rounded-lg mb-0.5"
                style={active ? { backgroundColor: colors.grey[2] } : undefined}
                activeOpacity={0.7}
              >
                <Icon
                  size={18}
                  color={active ? colors.green : colors.text.icon}
                />
                <Text
                  className="ml-3 text-lg"
                  weight={active ? FontWeight.Medium : undefined}
                  style={{ color: colors.text.primary }}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            );

            return item.href === "/membership" ? (
              <Anchor key={item.name} name={WalkthroughAnchor.MembershipLink}>
                {row}
              </Anchor>
            ) : (
              <View key={item.name}>{row}</View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}
