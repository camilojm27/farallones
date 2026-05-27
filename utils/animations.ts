import {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";

export function fadeInBlur(duration = 400) {
  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const start = () => {
    opacity.value = withTiming(1, { duration });
  };

  return { animatedStyle, start, opacity };
}

export function pulseAnimation(scaleAmount = 1.05, duration = 800) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const start = () => {
    scale.value = withRepeat(
      withSequence(
        withTiming(scaleAmount, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  };

  const stop = () => {
    scale.value = withTiming(1);
  };

  return { animatedStyle, start, stop, scale };
}

export function cloudSlide(offsetX = 50, opacityStart = 0, duration = 600) {
  const translateX = useSharedValue(offsetX);
  const opacity = useSharedValue(opacityStart);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: opacity.value,
  }));

  const start = () => {
    translateX.value = withTiming(0, { duration, easing: Easing.out(Easing.cubic) });
    opacity.value = withTiming(1, { duration, easing: Easing.out(Easing.ease) });
  };

  const reset = () => {
    translateX.value = offsetX;
    opacity.value = opacityStart;
  };

  return { animatedStyle, start, reset, translateX, opacity };
}
