import {
  type ReactNode,
  startTransition,
  useEffect,
  useRef,
  useState,
} from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { colors } from "../../lib/style/colors";

const DOT_SIZE = 8;
const ACTIVE_DOT_WIDTH = 20;
const DEFAULT_PAGE_RATIO = 0.86;
/** Leaves more of the next slide showing, for slides that are compared side by side. */
export const NARROW_PAGE_RATIO = 0.8;

function Dot({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  const width = useSharedValue(active ? ACTIVE_DOT_WIDTH : DOT_SIZE);
  useEffect(() => {
    width.value = withTiming(active ? ACTIVE_DOT_WIDTH : DOT_SIZE, {
      duration: 150,
    });
  }, [active, width]);
  const style = useAnimatedStyle(() => ({ width: width.value }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      hitSlop={{ top: 12, bottom: 12 }}
      className="h-6 px-1 items-center justify-center"
    >
      <Animated.View
        style={[
          style,
          {
            height: DOT_SIZE,
            borderRadius: DOT_SIZE / 2,
            backgroundColor: active ? colors.text.icon : colors.text.disabled,
          },
        ]}
      />
    </Pressable>
  );
}

/**
 * Slides at most of the width with the next one peeking in, moved by swipes
 * and dots. The caller owns the index, so it knows which slide is in front.
 */
export default function PeekCarousel({
  count,
  index,
  onIndexChange,
  renderSlide,
  slideKey,
  slideLabel,
  dotLabel,
  inset = 0,
  pageRatio = DEFAULT_PAGE_RATIO,
}: {
  count: number;
  index: number;
  onIndexChange: (index: number) => void;
  renderSlide: (position: number) => ReactNode;
  slideKey: (position: number) => string;
  slideLabel: (position: number) => string;
  dotLabel: (position: number) => string;
  /** Space before each slide, for a carousel that runs edge to edge. */
  inset?: number;
  /** A slide's share of the carousel's width. */
  pageRatio?: number;
}) {
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const page = Math.round(width * pageRatio);
  const scrollTarget = useRef<number | null>(null);
  const placed = useRef(false);
  const positions = Array.from({ length: count }, (_, position) => position);

  const goTo = (target: number) => {
    if (target === index) return;
    scrollTarget.current = target;
    scrollRef.current?.scrollTo({ x: target * page, animated: !reduceMotion });
    startTransition(() => onIndexChange(target));
  };

  return (
    <View
      className="gap-3"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled={Platform.OS === "web"}
          snapToInterval={Platform.OS === "web" ? undefined : page}
          decelerationRate="fast"
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: width - page }}
          scrollEventThrottle={16}
          onContentSizeChange={() => {
            if (placed.current) return;
            placed.current = true;
            if (index === 0) return;
            scrollTarget.current = index;
            scrollRef.current?.scrollTo({ x: index * page, animated: false });
          }}
          onScrollBeginDrag={() => {
            scrollTarget.current = null;
          }}
          onScroll={(event) => {
            const x = event.nativeEvent.contentOffset.x;
            // A scroll from the controls passes through the slides between,
            // so the selection waits for it to land.
            if (scrollTarget.current !== null) {
              if (Math.abs(x - scrollTarget.current * page) >= 1) return;
              scrollTarget.current = null;
            }
            const next = Math.round(x / page);
            if (next !== index) onIndexChange(next);
          }}
        >
          {positions.map((position) => (
            <View
              key={slideKey(position)}
              style={{
                width: page,
                paddingLeft: inset,
                // `pagingEnabled` on web wraps each slide in a column, which
                // it has to grow to fill for the slides to match heights.
                flexGrow: Platform.OS === "web" ? 1 : 0,
              }}
              accessibilityLabel={slideLabel(position)}
              accessibilityElementsHidden={position !== index}
              importantForAccessibility={
                position !== index ? "no-hide-descendants" : "auto"
              }
            >
              {renderSlide(position)}
            </View>
          ))}
        </ScrollView>
      )}

      {width > 0 && count > 1 && (
        <View className="flex-row items-center justify-center">
          {positions.map((position) => (
            <Dot
              key={slideKey(position)}
              active={position === index}
              label={dotLabel(position)}
              onPress={() => goTo(position)}
            />
          ))}
        </View>
      )}
    </View>
  );
}
