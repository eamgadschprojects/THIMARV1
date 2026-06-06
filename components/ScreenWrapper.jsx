import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../constants/theme';

const ScreenWrapper = ({ children, style, noAnimation = false }) => {
  const opacity = useSharedValue(noAnimation ? 1 : 0);
  const translateY = useSharedValue(noAnimation ? 0 : 18);

  useEffect(() => {
    if (!noAnimation) {
      opacity.value = withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) });
      translateY.value = withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) });
    }
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <SafeAreaView style={[styles.safe, style]}>
      <Animated.View style={[styles.inner, animStyle]}>{children}</Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  inner: {
    flex: 1,
  },
});

export default ScreenWrapper;
