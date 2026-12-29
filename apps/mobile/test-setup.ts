import { mock } from "bun:test";
import { createElement } from "react";
import "./lib/testing/motionStandIns";

// Metro defines this and bun doesn't. It runs as a preload, rather than per
// test file, because `bun test` shares one `globalThis` across the run: a file
// that set it would leak it into every file after it and no others.
Object.assign(globalThis, { __DEV__: true });

// Component tests render through react-dom. These stand-ins keep className
// and drop the rest.
const Host = ({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) => createElement("div", { className }, children ?? null);

// Bun can't parse react-native's Flow sources or reach the native modules. The
// rule's concern is a mock leaking from one file into later ones; a preload's
// mock reaches every file alike.
/* eslint-disable no-restricted-properties */
mock.module("react-native", () => ({
  NativeModules: {},
  Platform: {
    OS: "ios",
    select: <T>(options: { ios?: T; default?: T }) =>
      options.ios ?? options.default,
  },
  View: Host,
  ImageBackground: Host,
  Text: Host,
  Pressable: ({
    children,
    className,
    accessibilityRole,
    accessibilityLabel,
    onPress,
    onLayout,
  }: {
    children?: React.ReactNode;
    className?: string;
    accessibilityRole?: string;
    accessibilityLabel?: string;
    onPress?: () => void;
    onLayout?: (event: { nativeEvent: { layout: { width: number } } }) => void;
  }) =>
    createElement(
      "div",
      {
        className,
        role: accessibilityRole,
        "aria-label": accessibilityLabel,
        onClick: onPress,
        ref: (node: HTMLDivElement | null) => {
          if (!node || !onLayout || node.dataset.layoutBound) return;
          node.dataset.layoutBound = "true";
          node.addEventListener("layout", (event) => {
            const width = Number((event as CustomEvent<number>).detail);
            onLayout({ nativeEvent: { layout: { width } } });
          });
        },
      },
      children ?? null,
    ),
  TextInput: ({
    value,
    onChangeText,
    onBlur,
    accessibilityLabel,
    editable,
  }: {
    value?: string;
    onChangeText?: (text: string) => void;
    onBlur?: () => void;
    accessibilityLabel?: string;
    editable?: boolean;
  }) =>
    createElement("input", {
      value,
      "aria-label": accessibilityLabel,
      disabled: editable === false,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        onChangeText?.(event.target.value),
      onBlur,
    }),
  TouchableOpacity: Host,
  ScrollView: Host,
  StyleSheet: { absoluteFill: {}, create: (styles: unknown) => styles },
  ActivityIndicator: () => null,
  Image: ({
    source,
    onError,
  }: {
    source?: { uri?: string };
    onError?: () => void;
  }) => createElement("img", { src: source?.uri, onError }),
  AccessibilityInfo: { announceForAccessibility: () => {} },
  AppState: {
    currentState: "active",
    addEventListener: () => ({ remove: () => {} }),
  },
  Linking: { openURL: async () => {} },
  Dimensions: { addEventListener: () => ({ remove: () => {} }) },
  PixelRatio: { getFontScale: () => 1 },
  useWindowDimensions: () => ({ width: 400, height: 800 }),
}));
mock.module("expo-router", () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => ({}),
  usePathname: () => "/",
  useRouter: () => ({ replace: () => {} }),
  useUnstableGlobalHref: () => "/",
  router: { push: () => {}, dismissTo: () => {} },
}));
mock.module("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
mock.module("expo-updates", () => ({
  useUpdates: () => ({ isUpdatePending: false }),
}));
mock.module("expo-application", () => ({
  applicationId: "com.alliance.alliancemobile",
}));
mock.module("uniwind", () => ({ useResolveClassNames: () => ({}) }));
mock.module("react-native-markdown-display", () => ({ default: Host }));
mock.module("expo-device", () => ({
  DeviceType: { UNKNOWN: 0, PHONE: 1, TABLET: 2, DESKTOP: 3, TV: 4 },
  deviceType: 1,
}));
mock.module("expo", () => ({
  requireNativeModule: () => ({ clearAsync: async () => true }),
}));
mock.module("expo-notifications", () => ({
  setBadgeCountAsync: async () => true,
}));
mock.module("expo-localization", () => ({
  useLocales: () => [{ decimalSeparator: "." }],
}));
const secureStore = new Map<string, string>();
mock.module("expo-secure-store", () => ({
  getItemAsync: async (key: string) => secureStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) =>
    void secureStore.set(key, value),
  deleteItemAsync: async (key: string) => void secureStore.delete(key),
}));
// lucide-react-native pulls in react-native-svg, which bun can't load. Add an
// icon here when a component test renders it.
mock.module("lucide-react-native", () => ({
  ArrowRight: () => null,
  BookText: () => null,
  Calendar: () => null,
  Check: () => null,
  ClipboardList: () => null,
  ClockIcon: () => null,
  ExternalLink: () => null,
  FileText: () => null,
  Globe: () => null,
  Layers: () => null,
  Play: ({ viewBox }: { viewBox?: string }) =>
    createElement("svg", { viewBox }),
  QrCode: () => null,
  Search: () => null,
  Settings: () => null,
  User: () => null,
  UserPlus: () => null,
  X: () => null,
}));
/* eslint-enable no-restricted-properties */
