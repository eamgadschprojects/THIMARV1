import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import ScreenWrapper from '../../components/ScreenWrapper';
import ScreenHeader from '../../components/ScreenHeader';
import { useEvents } from '../../hooks/useFirebaseData';
import { DEMO_DATA } from '../../constants/demoData';
import { colors, fontSizes, fontWeights, spacing, borderRadius } from '../../constants/theme';

const FILTERS = ['All', 'pH', 'TDS', 'Water Level'];

const TYPE_COLOR = {
  pH: colors.primary,
  TDS: colors.accent,
  'Water Level': colors.warning,
};

const EventCard = ({ event, index }) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(28);

  React.useEffect(() => {
    opacity.value = withDelay(index * 80, withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) }));
    translateY.value = withDelay(index * 80, withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const borderColor = event.resolved ? colors.primary : colors.danger;
  const typeColor = TYPE_COLOR[event.type] || colors.textSecondary;

  const formattedTime = event.timestamp
    ? new Date(event.timestamp).toLocaleString([], {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : '';

  return (
    <Animated.View style={[styles.card, { borderLeftColor: borderColor }, animStyle]}>
      <View style={styles.cardTop}>
        <View style={styles.cardTopLeft}>
          <Text style={styles.cardTitle}>{event.title || event.event || '—'}</Text>
          {formattedTime ? <Text style={styles.cardTime}>{formattedTime}</Text> : null}
        </View>
        {event.type ? (
          <View style={[styles.typePill, { backgroundColor: typeColor + '18', borderColor: typeColor + '44' }]}>
            <Text style={[styles.typePillText, { color: typeColor }]}>{event.type}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.cardDetail}>{event.detail || event.cause || '—'}</Text>
      {event.resolved !== undefined && (
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: borderColor }]} />
          <Text style={[styles.statusText, { color: borderColor }]}>
            {event.resolved ? 'Resolved' : 'Active'}
          </Text>
        </View>
      )}
    </Animated.View>
  );
};

const AnalyzerScreen = () => {
  const firebaseEvents = useEvents();
  const [activeFilter, setActiveFilter] = useState('All');

  const events = (firebaseEvents && firebaseEvents.length > 0) ? firebaseEvents : DEMO_DATA.events;

  const filtered =
    activeFilter === 'All'
      ? events
      : events.filter((e) => (e.type || '').toLowerCase() === activeFilter.toLowerCase());

  return (
    <ScreenWrapper>
      <ScreenHeader title="Analyzer" subtitle="System event log" />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setActiveFilter(f)}
            style={[styles.filterChip, activeFilter === f && styles.filterChipActive]}
            activeOpacity={0.75}
          >
            <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {(filtered || []).map((event, i) => (
          <EventCard key={event.id || i} event={event} index={i} />
        ))}
        {filtered && filtered.length === 0 && (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>No matching events</Text>
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  filterRow: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A',
  },
  filterText: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    fontWeight: fontWeights.medium,
  },
  filterTextActive: {
    color: colors.primary,
    fontWeight: fontWeights.bold,
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  cardTopLeft: { flex: 1, marginRight: spacing.sm },
  cardTitle: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
  },
  cardTime: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  typePill: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexShrink: 0,
  },
  typePillText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
  },
  cardDetail: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
  },
  emptyWrap: { alignItems: 'center', paddingTop: spacing.xxxl },
  emptyIcon: { fontSize: 40, marginBottom: spacing.md },
  emptyTitle: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
});

export default AnalyzerScreen;
