import { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { StyleSheet, View } from 'react-native';
import { Colors } from '../../constants/colors';

interface SkeletonProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: object;
}

export function Skeleton({ width = '100%', height, borderRadius = 8, style }: SkeletonProps) {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.35, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.base,
        { width: width as number, height, borderRadius },
        animatedStyle,
        style,
      ]}
    />
  );
}

/** Pre-built skeleton layout mimicking the dashboard loading state */
export function DashboardSkeleton() {
  return (
    <View style={skeletonStyles.container}>
      {/* Hero card */}
      <View style={skeletonStyles.heroCard}>
        <Skeleton width="40%" height={12} borderRadius={6} />
        <Skeleton width="70%" height={44} borderRadius={10} style={{ marginTop: 8 }} />
        <Skeleton width="35%" height={12} borderRadius={6} style={{ marginTop: 8 }} />
      </View>
      {/* Section header */}
      <Skeleton width={90} height={14} borderRadius={6} style={{ marginBottom: 12 }} />
      {/* Cards row */}
      <View style={skeletonStyles.row}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={skeletonStyles.upcomingCard}>
            <Skeleton width={28} height={28} borderRadius={14} />
            <Skeleton width="80%" height={12} borderRadius={5} style={{ marginTop: 10 }} />
            <Skeleton width="55%" height={10} borderRadius={5} style={{ marginTop: 6 }} />
            <Skeleton width="65%" height={16} borderRadius={6} style={{ marginTop: 10 }} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** Pre-built skeleton layout for a subscription list */
export function SubscriptionListSkeleton() {
  return (
    <View style={skeletonStyles.listContainer}>
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={skeletonStyles.listRow}>
          <Skeleton width={44} height={44} borderRadius={12} />
          <View style={skeletonStyles.listInfo}>
            <Skeleton width="55%" height={14} borderRadius={6} />
            <Skeleton width="40%" height={11} borderRadius={5} style={{ marginTop: 6 }} />
          </View>
          <View style={skeletonStyles.listRight}>
            <Skeleton width={52} height={14} borderRadius={6} />
            <Skeleton width={24} height={10} borderRadius={5} style={{ marginTop: 6 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: Colors.surfaceElevated,
  },
});

const skeletonStyles = StyleSheet.create({
  container: { gap: 20 },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 8,
    gap: 0,
  },
  row: { flexDirection: 'row', gap: 10 },
  upcomingCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
  },
  listContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    marginHorizontal: 20,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  listInfo: { flex: 1, gap: 0 },
  listRight: { alignItems: 'flex-end', gap: 0 },
});
