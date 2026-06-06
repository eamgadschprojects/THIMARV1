import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { colors, fontSizes, fontWeights, spacing, borderRadius } from '../constants/theme';

const STATUS_COLORS = {
  normal: colors.primary,
  warning: colors.warning,
  danger: colors.danger,
  unknown: colors.textSecondary,
};

const AnimatedValue = ({ value, unit }) => {
  const displayVal = value !== null && value !== undefined ? String(value) : '—';
  return (
    <Text style={styles.value} numberOfLines={1}>
      {displayVal}
      {value !== null && value !== undefined && unit ? (
        <Text style={styles.unit}> {unit}</Text>
      ) : null}
    </Text>
  );
};

const SensorCard = ({
  label,
  value,
  unit,
  icon,
  status = 'unknown',
  lastUpdated,
  index = 0,
  style,
}) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);
  const scale = useSharedValue(0.96);

  useEffect(() => {
    const delay = index * 80;
    const timer = setTimeout(() => {
      opacity.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
      translateY.value = withSpring(0, { damping: 14 });
      scale.value = withSpring(1, { damping: 14 });
    }, delay);
    return () => clearTimeout(timer);
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const indicatorColor = STATUS_COLORS[status] || colors.textSecondary;

  const formattedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  return (
    <Animated.View style={[styles.card, { borderLeftColor: indicatorColor }, cardStyle, style]}>
      <View style={styles.row}>
        <Text style={styles.icon}>{icon}</Text>
        <View style={styles.info}>
          <Text style={styles.label}>{label}</Text>
          <AnimatedValue value={value} unit={unit} />
        </View>
        <View style={[styles.statusDot, { backgroundColor: indicatorColor }]} />
      </View>
      {formattedTime ? (
        <Text style={styles.timestamp}>Updated {formattedTime}</Text>
      ) : (
        <Text style={styles.timestamp}>Waiting for data…</Text>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.base,
    borderLeftWidth: 3,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    fontSize: 22,
    marginRight: spacing.md,
  },
  info: { flex: 1 },
  label: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    fontWeight: fontWeights.medium,
    marginBottom: 2,
  },
  value: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
  },
  unit: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.regular,
    color: colors.textSecondary,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: spacing.sm,
  },
  timestamp: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});

export default SensorCard;
