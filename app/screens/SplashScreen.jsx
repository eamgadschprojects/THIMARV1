import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontSizes, fontWeights, spacing, borderRadius } from '../../constants/theme';

const { width } = Dimensions.get('window');
const ONBOARDING_KEY = '@hydrosense_onboarding_done';

const slides = [
  {
    id: 0,
    title: 'HydroSense',
    tagline: 'Precision. Automated. Alive.',
    body: 'Monitor your ESP32-powered hydroponic system from anywhere, in real time.',
  },
  {
    id: 1,
    title: 'Live Sensor Data',
    tagline: 'pH · TDS · Water Level',
    body: 'Watch pH, TDS, and float sensor readings update the moment your ESP32 pushes new data.',
    features: ['🌡️  pH Level monitoring', '⚗️  TDS / nutrient strength', '💦  Water level detection'],
  },
  {
    id: 2,
    title: 'Auto-Dosing & AI Help',
    tagline: 'Your system works while you rest',
    body: 'Peristaltic pumps correct pH and nutrients automatically. HydroBot answers all your questions.',
    cta: true,
  },
];

const Logo = () => {
  const glow = useSharedValue(0.4);
  useEffect(() => {
    glow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.4, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, []);
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));
  return (
    <View style={logoStyles.wrap}>
      <Animated.View style={[logoStyles.glowRing, glowStyle]} />
      <View style={logoStyles.circle}>
        <Text style={logoStyles.leaf}>🌿</Text>
      </View>
    </View>
  );
};

const logoStyles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  glowRing: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primary + '30',
  },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary + '22',
    borderWidth: 2,
    borderColor: colors.primary + '66',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaf: { fontSize: 36 },
});

const SlideContent = ({ slide, onStart }) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(24);
  useEffect(() => {
    opacity.value = withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) });
    translateY.value = withSpring(0, { damping: 14 });
  }, []);
  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.slide, animStyle]}>
      {slide.id === 0 ? (
        <Logo />
      ) : (
        <Text style={styles.slideEmoji}>
          {slide.id === 1 ? '📡' : '🤖'}
        </Text>
      )}
      <Text style={styles.slideTitle}>{slide.title}</Text>
      <Text style={styles.slideTagline}>{slide.tagline}</Text>
      <Text style={styles.slideBody}>{slide.body}</Text>
      {slide.features?.map((f) => (
        <Text key={f} style={styles.feature}>{f}</Text>
      ))}
      {slide.cta && (
        <TouchableOpacity style={styles.ctaButton} onPress={onStart} activeOpacity={0.85}>
          <Text style={styles.ctaText}>Get Started</Text>
        </TouchableOpacity>
      )}
    </Animated.View>
  );
};

const SplashScreen = ({ navigation }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollRef = useRef(null);

  const handleScroll = (e) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    setCurrentIndex(idx);
  };

  const handleFinish = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    navigation.replace('Login');
  };

  const handleSkip = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    navigation.replace('Login');
  };

  const goToNext = () => {
    if (currentIndex < slides.length - 1) {
      scrollRef.current?.scrollTo({ x: (currentIndex + 1) * width, animated: true });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <TouchableOpacity style={styles.skipBtn} onPress={handleSkip} activeOpacity={0.7}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
      >
        {slides.map((slide) => (
          <View key={slide.id} style={{ width }}>
            <SlideContent slide={slide} onStart={handleFinish} />
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {slides.map((_, i) => (
            <View key={i} style={[styles.dot, i === currentIndex && styles.dotActive]} />
          ))}
        </View>
        {currentIndex < slides.length - 1 && (
          <TouchableOpacity style={styles.nextBtn} onPress={goToNext} activeOpacity={0.85}>
            <Text style={styles.nextText}>Next →</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  skipBtn: {
    position: 'absolute',
    top: spacing.xl + spacing.base,
    right: spacing.base,
    zIndex: 10,
    padding: spacing.sm,
  },
  skipText: {
    color: colors.textSecondary,
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
  },
  slideEmoji: {
    fontSize: 72,
    marginBottom: spacing.xl,
  },
  slideTitle: {
    fontSize: fontSizes.xxl,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
    letterSpacing: -0.5,
  },
  slideTagline: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.medium,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: spacing.base,
  },
  slideBody: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  feature: {
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    alignSelf: 'flex-start',
  },
  ctaButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.base,
    borderRadius: borderRadius.xl,
    marginTop: spacing.xl,
  },
  ctaText: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.bold,
    color: '#fff',
  },
  footer: {
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: { flexDirection: 'row', gap: spacing.sm },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 22,
  },
  nextBtn: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  nextText: {
    color: colors.textPrimary,
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
  },
});

export { ONBOARDING_KEY };
export default SplashScreen;
