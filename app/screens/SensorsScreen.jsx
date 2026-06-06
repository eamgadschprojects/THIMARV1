import React, { useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import ScreenWrapper from '../../components/ScreenWrapper';
import ScreenHeader from '../../components/ScreenHeader';
import useFirebaseData from '../../hooks/useFirebaseData';
import { useSensorStatus } from '../../hooks/useFirebaseData';
import { DEMO_DATA } from '../../constants/demoData';
import { colors, fontSizes, fontWeights, spacing, borderRadius } from '../../constants/theme';

const TONE_COLOR = { green: colors.primary, blue: colors.accent, amber: colors.warning, purple: colors.purple };

const SignalBars = ({ bars }) => (
  <View style={signalStyles.container}>
    {[1, 2, 3].map((b) => (
      <View
        key={b}
        style={[
          signalStyles.bar,
          { height: 4 + b * 3 },
          b <= bars ? signalStyles.barActive : signalStyles.barInactive,
        ]}
      />
    ))}
  </View>
);

const signalStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 4, borderRadius: 2 },
  barActive: { backgroundColor: colors.primary },
  barInactive: { backgroundColor: colors.border },
});

const StatusPill = ({ status }) => {
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    if (status === 'Online') {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 700, easing: Easing.inOut(Easing.ease) }),
          withTiming(1,    { duration: 700, easing: Easing.inOut(Easing.ease) })
        ),
        -1, false
      );
      pulseOpacity.value = withRepeat(
        withSequence(withTiming(0.5, { duration: 700 }), withTiming(1, { duration: 700 })),
        -1, false
      );
    }
  }, [status]);

  const pillAnim = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const color =
    status === 'Online' ? colors.primary :
    status === 'Needs Calibration' ? colors.warning :
    colors.danger;

  return (
    <Animated.View style={[pillStyles.pill, { backgroundColor: color + '22', borderColor: color }, status === 'Online' && pillAnim]}>
      <Text style={[pillStyles.text, { color }]}>{status}</Text>
    </Animated.View>
  );
};

const pillStyles = StyleSheet.create({
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
  },
  text: { fontSize: fontSizes.xs, fontWeight: fontWeights.bold },
});

const SensorCard = ({ sensor, index }) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    opacity.value = withDelay(index * 100, withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) }));
    translateY.value = withDelay(index * 100, withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const toneColor = TONE_COLOR[sensor.tone] || colors.textSecondary;

  return (
    <Animated.View style={[cardStyles.card, animStyle]}>
      {/* Top row: icon circle + info + signal */}
      <View style={cardStyles.topRow}>
        <View style={[cardStyles.iconCircle, { backgroundColor: toneColor + '18' }]}>
          <Text style={cardStyles.iconEmoji}>
            {sensor.id === 'ph' ? '🧪' : sensor.id === 'tds' ? '⚗️' : sensor.id === 'temperature' ? '🌡️' : '💧'}
          </Text>
        </View>

        <View style={cardStyles.info}>
          <Text style={cardStyles.sensorName}>{sensor.name}</Text>
          <Text style={cardStyles.modelName}>{sensor.model}</Text>
        </View>

        <View style={cardStyles.rightCol}>
          <SignalBars bars={sensor.signal} />
        </View>
      </View>

      {/* Reading + status pill */}
      <View style={cardStyles.readingRow}>
        <Text style={[cardStyles.reading, { color: toneColor }]}>{sensor.reading}</Text>
        <StatusPill status={sensor.state} />
      </View>

      {/* Bottom strip: calibration + calibrate link */}
      <View style={cardStyles.bottomStrip}>
        <Text style={cardStyles.metaLabel}>
          Last calibration: <Text style={cardStyles.metaValue}>{sensor.calib}</Text>
        </Text>
        <TouchableOpacity activeOpacity={0.7}>
          <Text style={cardStyles.calibrateLink}>Calibrate</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconEmoji: { fontSize: 22 },
  info: { flex: 1 },
  sensorName: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
  },
  modelName: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rightCol: { alignItems: 'flex-end' },
  readingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  reading: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
  },
  bottomStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  metaLabel: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },
  metaValue: {
    color: colors.textPrimary,
    fontWeight: fontWeights.medium,
  },
  calibrateLink: {
    fontSize: fontSizes.xs,
    color: colors.accent,
    fontWeight: fontWeights.bold,
  },
});

const SensorsScreen = () => {
  const { data, lastUpdated } = useFirebaseData();
  const sensorStatuses = useSensorStatus();

  const sensors = DEMO_DATA.sensors.map((ds) => {
    const liveReading =
      ds.id === 'ph'          ? data.ph :
      ds.id === 'tds'         ? data.tds :
      ds.id === 'temperature' ? data.temperature :
      ds.id === 'float'       ? (data.float !== null && data.float !== undefined ? (data.float ? 'Full' : 'Empty') : null) :
      null;
    return {
      ...ds,
      reading: liveReading !== null && liveReading !== undefined ? String(liveReading) : ds.reading,
      signal: lastUpdated[ds.id] ? Math.min(3, Math.max(1, 3 - Math.floor((Date.now() - new Date(lastUpdated[ds.id]).getTime()) / 60000))) : ds.signal,
      state: sensorStatuses[ds.id]?.status || ds.state,
      calib: sensorStatuses[ds.id]?.lastCalibration || ds.calib,
    };
  });

  return (
    <ScreenWrapper>
      <ScreenHeader title="Sensors" subtitle="Hardware health & calibration" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {sensors.map((s, i) => (
          <SensorCard key={s.id} sensor={s} index={i} />
        ))}
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
});

export default SensorsScreen;
