import { useEffect, useRef } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, type TextStyle } from 'react-native';
import { Colors } from '../../constants/colors';

interface Props {
  value: number;
  formatter: (v: number) => string;
  style?: TextStyle;
}

/**
 * Renders a formatted number that fades + scales when the value changes.
 * Pass a stable `formatter` function (or define it outside the component).
 */
export function AnimatedNumber({ value, formatter, style }: Props) {
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);
  const prevValue = useRef<number | null>(null);

  useEffect(() => {
    // Skip animation on first render
    if (prevValue.current === null) {
      prevValue.current = value;
      return;
    }
    if (prevValue.current === value) return;
    prevValue.current = value;

    // Quick out → in transition
    opacity.value = withSequence(
      withTiming(0.4, { duration: 120 }),
      withTiming(1, { duration: 200 }),
    );
    scale.value = withSequence(
      withSpring(0.94, { damping: 20, stiffness: 400 }),
      withSpring(1, { damping: 18, stiffness: 300 }),
    );
  }, [value]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.Text style={[styles.base, style, animatedStyle]}>
      {formatter(value)}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  base: {
    color: Colors.textPrimary,
  },
});
