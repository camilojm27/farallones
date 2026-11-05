import {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";

export function useFadeInBlur(duration = 400) {
  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  const start = () => {
    opacity.set(withTiming(1, { duration }));
  };

  return { animatedStyle, start, opacity };
}

export function usePulseAnimation(scaleAmount = 1.05, duration = 800) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const start = () => {
    scale.set(withRepeat(
      withSequence(
        withTiming(scaleAmount, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    ));
  };

  const stop = () => {
    scale.set(withTiming(1));
  };

  return { animatedStyle, start, stop, scale };
}

export function useCloudSlide(offsetX = 50, opacityStart = 0, duration = 600) {
  const translateX = useSharedValue(offsetX);
  const opacity = useSharedValue(opacityStart);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
    opacity: opacity.get(),
  }));

  const start = () => {
    translateX.set(withTiming(0, { duration, easing: Easing.out(Easing.cubic) }));
    opacity.set(withTiming(1, { duration, easing: Easing.out(Easing.ease) }));
  };

  const reset = () => {
    translateX.set(offsetX);
    opacity.set(opacityStart);
  };

  return { animatedStyle, start, reset, translateX, opacity };
}
