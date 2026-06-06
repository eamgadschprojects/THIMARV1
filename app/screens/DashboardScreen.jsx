import React, { useState } from 'react';
import { ScrollView, StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import ScreenWrapper from '../../components/ScreenWrapper';
import PlantSelector from '../../components/PlantSelector';
import useFirebaseData from '../../hooks/useFirebaseData';
import { PLANTS, getSensorStatus } from '../../constants/thresholds';
import { useCustomPlants } from '../../context/CustomPlantsContext';
import { DEMO_DATA } from '../../constants/demoData';
import { colors, fontSizes, fontWeights, spacing, borderRadius } from '../../constants/theme';

const STATUS_COLOR = {
  normal: colors.primary,
  warning: colors.warning,
  danger: colors.danger,
  unknown: colors.textSecondary,
};

const FadeCard = ({ index, style, children }) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);
  React.useEffect(() => {
    opacity.value = withDelay(index * 80, withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) }));
    translateY.value = withDelay(index * 80, withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) }));
  }, []);
  const anim = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
};

const MetricCard = ({ label, value, unit, status, icon, index }) => {
  const color = STATUS_COLOR[status] || colors.textSecondary;
  return (
    <FadeCard index={index} style={styles.metricCard}>
      <View style={[styles.metricIconWrap, { backgroundColor: color + '18' }]}>
        <Text style={styles.metricIcon}>{icon}</Text>
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color }]}>
        {value !== null && value !== undefined ? String(value) : '—'}
      </Text>
      {unit ? <Text style={styles.metricUnit}>{unit}</Text> : null}
    </FadeCard>
  );
};

const WaterCard = ({ isFull, index }) => {
  const known = isFull !== null && isFull !== undefined;
  const full = known ? Boolean(isFull) : null;
  const color = !known ? colors.textSecondary : full ? colors.primary : colors.danger;
  const statusText = !known ? '—' : full ? 'Full' : 'Low — Refill';

  return (
    <FadeCard index={index} style={styles.waterCard}>
      <View style={styles.waterTop}>
        <View style={[styles.metricIconWrap, { backgroundColor: color + '18' }]}>
          <Text style={styles.metricIcon}>💧</Text>
        </View>
        <View style={styles.waterInfo}>
          <Text style={styles.metricLabel}>Water Level</Text>
          <Text style={[styles.metricValue, { color }]}>{statusText}</Text>
        </View>
        <View style={[styles.waterBadge, { backgroundColor: color + '1A', borderColor: color + '55' }]}>
          <Text style={[styles.waterBadgeText, { color }]}>Float Sensor</Text>
        </View>
      </View>
    </FadeCard>
  );
};

const PumpMiniCard = ({ pump, index }) => {
  const color = pump.status === 'normal' ? colors.primary : pump.status === 'warning' ? colors.warning : colors.danger;
  return (
    <FadeCard index={index} style={styles.pumpCard}>
      <View style={[styles.pumpDot, { backgroundColor: color }]} />
      <Text style={styles.pumpName}>{pump.name}</Text>
      <Text style={styles.pumpRole}>{pump.role}</Text>
      <Text style={[styles.pumpState, { color }]}>{pump.state}</Text>
    </FadeCard>
  );
};

const DashboardScreen = () => {
  const [selectedPlantId, setSelectedPlantId] = useState('thai_chili');
  const { data, lastUpdated } = useFirebaseData();
  const { customPlants } = useCustomPlants();
  const allPlants = [...PLANTS, ...customPlants];
  const plant = allPlants.find((p) => p.id === selectedPlantId) || PLANTS[0];

  const ph          = data.ph          ?? DEMO_DATA.ph;
  const tds         = data.tds         ?? DEMO_DATA.tds;
  const temperature = data.temperature ?? DEMO_DATA.temperature;
  const waterFull   = data.float !== null && data.float !== undefined ? data.float : DEMO_DATA.waterFull;

  const phStatus   = getSensorStatus(ph,  plant.thresholds.ph);
  const tdsStatus  = getSensorStatus(tds, plant.thresholds.tds);
  const tempStatus = plant.thresholds.temperature
    ? getSensorStatus(temperature, plant.thresholds.temperature)
    : 'unknown';

  const pumps = DEMO_DATA.pumps;

  return (
    <ScreenWrapper>
      {/* Greeting header */}
      <View style={styles.greetingRow}>
        <View>
          <Text style={styles.greetingEyebrow}>{DEMO_DATA.user.greeting} 👋</Text>
          <Text style={styles.greetingName}>{DEMO_DATA.user.name}</Text>
        </View>
        <TouchableOpacity style={styles.bellWrap} activeOpacity={0.7}>
          <Text style={styles.bellIcon}>🔔</Text>
          <View style={styles.bellBadge} />
        </TouchableOpacity>
      </View>

      <PlantSelector selectedId={selectedPlantId} onSelect={setSelectedPlantId} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* 2-col metric grid */}
        <View style={styles.metricGrid}>
          <MetricCard
            label="pH Level"
            value={ph}
            unit="pH"
            status={phStatus}
            icon="🧪"
            index={0}
          />
          <MetricCard
            label="TDS / PPM"
            value={tds ? tds.toLocaleString() : null}
            unit="ppm"
            status={tdsStatus}
            icon="⚗️"
            index={1}
          />
          <MetricCard
            label="Temperature"
            value={temperature !== null ? String(temperature) : null}
            unit="°C"
            status={tempStatus}
            icon="🌡️"
            index={2}
          />
        </View>

        {/* Full-width water card */}
        <WaterCard isFull={waterFull} index={2} />

        {/* Pump section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>Dosing Pumps</Text>
        </View>
        <View style={styles.pumpGrid}>
          {pumps.map((pump, i) => (
            <PumpMiniCard key={pump.id} pump={pump} index={3 + i} />
          ))}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.base,
    paddingBottom: spacing.sm,
  },
  greetingEyebrow: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    fontWeight: fontWeights.medium,
  },
  greetingName: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  bellWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellIcon: { fontSize: 18 },
  bellBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.card,
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  metricGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  metricIcon: { fontSize: 18 },
  metricLabel: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    fontWeight: fontWeights.medium,
    marginBottom: 2,
  },
  metricValue: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
  },
  metricUnit: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  waterCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  waterTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  waterInfo: { flex: 1, marginLeft: spacing.md },
  waterBadge: {
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  waterBadgeText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
  },
  sectionHeader: {
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.bold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  pumpGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  pumpCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  pumpDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: spacing.xs,
  },
  pumpName: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  pumpRole: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  pumpState: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
    textAlign: 'center',
    marginTop: 4,
  },
});

export default DashboardScreen;
