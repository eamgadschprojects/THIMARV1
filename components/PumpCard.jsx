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

const PumpCard = ({ label, value, icon, index = 0, lastUpdated }) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    const delay = index * 80;
    const timer = setTimeout(() => {
      opacity.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
      translateY.value = withSpring(0, { damping: 14 });
    }, delay);
    return () => clearTimeout(timer);
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const isOn = value === true || value === 'on' || value === 1;
  const isOff = value === false || value === 'off' || value === 0;
  const isUnknown = value === null || value === undefined;

  const statusText = isUnknown ? '—' : isOn ? 'ON' : 'OFF';
  const statusColor = isUnknown ? colors.textSecondary : isOn ? colors.primary : colors.textSecondary;
  const borderColor = isUnknown ? colors.border : isOn ? colors.primary : colors.border;

  const formattedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  return (
    <Animated.View style={[styles.card, { borderLeftColor: borderColor }, animStyle]}>
      <View style={styles.row}>
        <Text style={styles.icon}>{icon}</Text>
        <View style={styles.info}>
          <Text style={styles.label}>{label}</Text>
          <Text style={[styles.status, { color: statusColor }]}>{statusText}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: statusColor + '22', borderColor: statusColor }]}>
          <Text style={[styles.pillText, { color: statusColor }]}>{statusText}</Text>
        </View>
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
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { fontSize: 22, marginRight: spacing.md },
  info: { flex: 1 },
  label: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    fontWeight: fontWeights.medium,
    marginBottom: 2,
  },
  status: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.bold,
  },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  pillText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
  },
  timestamp: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});

export default PumpCard;
