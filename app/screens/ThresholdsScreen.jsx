import React, { useState } from 'react';
import {
  ScrollView, View, Text, TouchableOpacity, StyleSheet, Platform,
  Modal, TextInput, KeyboardAvoidingView, TouchableWithoutFeedback,
  Keyboard, Alert,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import ScreenWrapper from '../../components/ScreenWrapper';
import ScreenHeader from '../../components/ScreenHeader';
import useFirebaseData from '../../hooks/useFirebaseData';
import { PLANTS } from '../../constants/thresholds';
import { DEMO_DATA } from '../../constants/demoData';
import { useCustomPlants } from '../../context/CustomPlantsContext';
import { colors, fontSizes, fontWeights, spacing, borderRadius } from '../../constants/theme';

// ─── RangeBar ────────────────────────────────────────────────────────────────

const RangeBar = ({ current, min, max, color }) => {
  if (min === null || max === null || current === null) return null;
  const total = max - min;
  if (total <= 0) return null;
  const rawPct = ((current - min) / total) * 100;
  const clampedPct = Math.min(Math.max(rawPct, 0), 100);
  return (
    <View style={rangeStyles.wrap}>
      <View style={rangeStyles.track}>
        <View style={[rangeStyles.fill, { width: `${clampedPct}%`, backgroundColor: color }]} />
      </View>
      <View style={[rangeStyles.thumb, { left: `${clampedPct}%`, borderColor: color }]} />
      <View style={rangeStyles.labels}>
        <Text style={rangeStyles.minLabel}>{min}</Text>
        <Text style={rangeStyles.maxLabel}>{max}</Text>
      </View>
    </View>
  );
};

const rangeStyles = StyleSheet.create({
  wrap: { marginTop: spacing.xs, position: 'relative' },
  track: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: { position: 'absolute', top: 0, left: 0, height: 6, borderRadius: 3 },
  thumb: {
    position: 'absolute',
    top: -5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.background,
    borderWidth: 2,
    marginLeft: -8,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  minLabel: { fontSize: fontSizes.xs, color: colors.textSecondary },
  maxLabel: { fontSize: fontSizes.xs, color: colors.textSecondary },
});

// ─── MonoPill ─────────────────────────────────────────────────────────────────

const MonoPill = ({ text, color }) => (
  <View style={[pillStyles.pill, { backgroundColor: color + '18', borderColor: color + '44' }]}>
    <Text style={[pillStyles.text, { color }]}>{text}</Text>
  </View>
);

const pillStyles = StyleSheet.create({
  pill: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginRight: 6,
  },
  text: {
    fontFamily: Platform?.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
  },
});

// ─── MiniStat ─────────────────────────────────────────────────────────────────

const MiniStat = ({ label, value, color }) => (
  <View style={miniStyles.tile}>
    <Text style={[miniStyles.value, { color }]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={miniStyles.label} numberOfLines={1}>{label}</Text>
  </View>
);

const miniStyles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: 3,
  },
  value: {
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.bold,
    marginBottom: 2,
  },
  label: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

// ─── PlantCard ────────────────────────────────────────────────────────────────

const PlantCard = ({ plant, isExpanded, onToggle, liveData, onDelete }) => {
  const expandHeight = useSharedValue(0);
  const expandOpacity = useSharedValue(0);

  React.useEffect(() => {
    expandHeight.value = withTiming(isExpanded ? 1 : 0, { duration: 300, easing: Easing.out(Easing.quad) });
    expandOpacity.value = withTiming(isExpanded ? 1 : 0, { duration: 250 });
  }, [isExpanded]);

  const expandStyle = useAnimatedStyle(() => ({
    maxHeight: expandHeight.value * 600,
    opacity: expandOpacity.value,
    overflow: 'hidden',
  }));

  const { ph, tds, ec, temperature } = plant.thresholds;
  const hasPhRange   = ph?.min !== null && ph?.max !== null;
  const hasTdsRange  = tds?.min !== null && tds?.max !== null;
  const hasTempRange = temperature?.min !== null && temperature?.max !== null;

  const phLabel  = hasPhRange  ? `pH ${ph.min}–${ph.max}` : 'pH —';
  const tdsLabel = hasTdsRange ? `TDS ${tds.min}–${tds.max}` : 'TDS —';

  const livePh   = liveData.ph          ?? (plant.id === 'thai_chili' ? DEMO_DATA.ph   : null);
  const liveTds  = liveData.tds         ?? (plant.id === 'thai_chili' ? DEMO_DATA.tds  : null);
  const liveTemp = liveData.temperature ?? (plant.id === 'thai_chili' ? DEMO_DATA.temperature : null);

  const isCustom = plant.isCustom === true;

  return (
    <View style={cardStyles.card}>
      <TouchableOpacity style={cardStyles.header} onPress={onToggle} activeOpacity={0.8}>
        <View style={cardStyles.headerLeft}>
          <Text style={cardStyles.emoji}>{plant.emoji}</Text>
          <View style={cardStyles.headerInfo}>
            <Text style={cardStyles.name} numberOfLines={1}>{plant.name}</Text>
            {plant.badge && (
              <View style={cardStyles.badge}>
                <Text style={cardStyles.badgeText}>{plant.badge}</Text>
              </View>
            )}
            {isCustom && (
              <View style={[cardStyles.badge, cardStyles.customBadge]}>
                <Text style={[cardStyles.badgeText, cardStyles.customBadgeText]}>Custom</Text>
              </View>
            )}
          </View>
        </View>
        <View style={cardStyles.pillsRow}>
          <MonoPill text={phLabel}  color={colors.primary} />
          <MonoPill text={tdsLabel} color={colors.accent} />
        </View>
        <Text style={cardStyles.chevron}>{isExpanded ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      <Animated.View style={expandStyle}>
        <View style={cardStyles.body}>
          {/* Row 1: threshold ranges */}
          <View style={cardStyles.miniRow}>
            <MiniStat label="pH Range"  value={hasPhRange  ? `${ph.min}–${ph.max}`  : '—'} color={colors.primary} />
            <MiniStat label="TDS Range" value={hasTdsRange ? `${tds.min}–${tds.max}` : '—'} color={colors.accent} />
            <MiniStat label="EC (mS)"   value={ec?.min !== null && ec?.max !== null ? `${ec.min}–${ec.max}` : '—'} color={colors.warning} />
          </View>

          {/* Row 2: live readings */}
          <View style={[cardStyles.miniRow, cardStyles.miniRowGap]}>
            <MiniStat label="Live pH"   value={livePh  !== null ? String(livePh)  : '—'} color={colors.primary} />
            <MiniStat label="Live TDS"  value={liveTds !== null ? liveTds.toLocaleString() : '—'} color={colors.accent} />
            <MiniStat label="Temp (°C)" value={liveTemp !== null ? String(liveTemp) : '—'} color={colors.purple} />
          </View>

          {/* pH range bar */}
          {hasPhRange && livePh !== null && (
            <View style={cardStyles.rangeSection}>
              <View style={cardStyles.rangeLabelRow}>
                <Text style={cardStyles.rangeLabel}>pH</Text>
                <Text style={[cardStyles.rangeCurrent, { color: colors.primary }]}>▲ {livePh}</Text>
              </View>
              <RangeBar current={livePh} min={ph.min} max={ph.max} color={colors.primary} />
            </View>
          )}

          {/* TDS range bar */}
          {hasTdsRange && liveTds !== null && (
            <View style={cardStyles.rangeSection}>
              <View style={cardStyles.rangeLabelRow}>
                <Text style={cardStyles.rangeLabel}>TDS (ppm)</Text>
                <Text style={[cardStyles.rangeCurrent, { color: colors.accent }]}>▲ {liveTds}</Text>
              </View>
              <RangeBar current={liveTds} min={tds.min} max={tds.max} color={colors.accent} />
            </View>
          )}

          {/* Temperature range bar */}
          {hasTempRange && liveTemp !== null && (
            <View style={cardStyles.rangeSection}>
              <View style={cardStyles.rangeLabelRow}>
                <Text style={cardStyles.rangeLabel}>Temperature</Text>
                <Text style={[cardStyles.rangeCurrent, { color: colors.purple }]}>▲ {liveTemp} °C</Text>
              </View>
              <RangeBar current={liveTemp} min={temperature.min} max={temperature.max} color={colors.purple} />
            </View>
          )}

          <Text style={cardStyles.careNote}>💡 {plant.careNote || 'No care notes added.'}</Text>

          {isCustom && (
            <TouchableOpacity style={cardStyles.deleteBtn} onPress={onDelete} activeOpacity={0.7}>
              <Text style={cardStyles.deleteBtnText}>Remove Plant</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </View>
  );
};

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.base,
    gap: spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  headerInfo: { flex: 1, minWidth: 0 },
  emoji: { fontSize: 24 },
  name: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
  },
  badge: {
    marginTop: 3,
    backgroundColor: colors.primary + '22',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: fontSizes.xs,
    color: colors.primary,
    fontWeight: fontWeights.bold,
  },
  customBadge: {
    backgroundColor: colors.purple + '22',
  },
  customBadgeText: {
    color: colors.purple,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  chevron: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    flexShrink: 0,
  },
  body: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  miniRow: {
    flexDirection: 'row',
    marginHorizontal: -3,
  },
  miniRowGap: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  rangeSection: { marginBottom: spacing.md },
  rangeLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  rangeLabel: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  rangeCurrent: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.bold,
  },
  careNote: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    lineHeight: 18,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  deleteBtn: {
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.danger + '66',
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: fontSizes.sm,
    color: colors.danger,
    fontWeight: fontWeights.bold,
  },
});

// ─── Add Plant Modal ──────────────────────────────────────────────────────────

const EMPTY_FORM = {
  name: '',
  emoji: '',
  phMin: '', phMax: '',
  tdsMin: '', tdsMax: '',
  ecMin: '', ecMax: '',
  tempMin: '', tempMax: '',
  careNote: '',
};

const FormField = ({ label, value, onChangeText, placeholder, keyboardType = 'default' }) => (
  <View style={formStyles.field}>
    <Text style={formStyles.fieldLabel}>{label}</Text>
    <TextInput
      style={formStyles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textSecondary}
      keyboardType={keyboardType}
      autoCorrect={false}
    />
  </View>
);

const RangePair = ({ label, minValue, maxValue, onChangeMin, onChangeMax }) => (
  <View style={formStyles.rangePair}>
    <Text style={formStyles.fieldLabel}>{label}</Text>
    <View style={formStyles.rangeInputRow}>
      <TextInput
        style={[formStyles.input, formStyles.rangeInput]}
        value={minValue}
        onChangeText={onChangeMin}
        placeholder="Min"
        placeholderTextColor={colors.textSecondary}
        keyboardType="numeric"
      />
      <Text style={formStyles.rangeSep}>–</Text>
      <TextInput
        style={[formStyles.input, formStyles.rangeInput]}
        value={maxValue}
        onChangeText={onChangeMax}
        placeholder="Max"
        placeholderTextColor={colors.textSecondary}
        keyboardType="numeric"
      />
    </View>
  </View>
);

const formStyles = StyleSheet.create({
  field: { marginBottom: spacing.md },
  fieldLabel: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    fontWeight: fontWeights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    color: colors.textPrimary,
    fontSize: fontSizes.md,
  },
  rangePair: { marginBottom: spacing.md },
  rangeInputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rangeInput: { flex: 1 },
  rangeSep: { color: colors.textSecondary, fontSize: fontSizes.lg, fontWeight: fontWeights.bold },
});

const parseNum = (str) => {
  const n = parseFloat(str);
  return isNaN(n) ? null : n;
};

const AddPlantModal = ({ visible, onClose, onSave }) => {
  const [form, setForm] = useState(EMPTY_FORM);

  const set = (key) => (val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSave = () => {
    const name = form.name.trim();
    if (!name) { Alert.alert('Missing name', 'Please enter a plant name.'); return; }

    const phMin = parseNum(form.phMin), phMax = parseNum(form.phMax);
    const tdsMin = parseNum(form.tdsMin), tdsMax = parseNum(form.tdsMax);
    const ecMin = parseNum(form.ecMin), ecMax = parseNum(form.ecMax);
    const tempMin = parseNum(form.tempMin), tempMax = parseNum(form.tempMax);

    if (phMin !== null && phMax !== null && phMin >= phMax) {
      Alert.alert('Invalid pH range', 'Min must be less than Max.'); return;
    }
    if (tdsMin !== null && tdsMax !== null && tdsMin >= tdsMax) {
      Alert.alert('Invalid TDS range', 'Min must be less than Max.'); return;
    }

    const plant = {
      id: `custom_${Date.now()}`,
      name,
      emoji: form.emoji.trim() || '🌱',
      isActive: false,
      isCustom: true,
      badge: null,
      careNote: form.careNote.trim() || null,
      thresholds: {
        ph:          { min: phMin,   max: phMax,   label: 'pH Range' },
        tds:         { min: tdsMin,  max: tdsMax,  label: 'TDS (PPM)' },
        ec:          { min: ecMin,   max: ecMax,   label: 'EC (mS/cm)' },
        temperature: { min: tempMin, max: tempMax, label: 'Temp (°C)' },
      },
    };

    onSave(plant);
    setForm(EMPTY_FORM);
    onClose();
  };

  const handleClose = () => {
    setForm(EMPTY_FORM);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={modalStyles.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={modalStyles.sheet}
          >
            <View style={modalStyles.handle} />
            <View style={modalStyles.titleRow}>
              <Text style={modalStyles.title}>Add Custom Plant</Text>
              <TouchableOpacity onPress={handleClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Text style={modalStyles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={modalStyles.form}>
                <View style={modalStyles.nameRow}>
                  <View style={modalStyles.emojiWrap}>
                    <Text style={formStyles.fieldLabel}>Emoji</Text>
                    <TextInput
                      style={[formStyles.input, modalStyles.emojiInput]}
                      value={form.emoji}
                      onChangeText={set('emoji')}
                      placeholder="🌱"
                      placeholderTextColor={colors.textSecondary}
                      maxLength={2}
                    />
                  </View>
                  <View style={modalStyles.nameWrap}>
                    <FormField
                      label="Plant Name *"
                      value={form.name}
                      onChangeText={set('name')}
                      placeholder="e.g. Strawberry"
                    />
                  </View>
                </View>

                <RangePair label="pH Thresholds"          minValue={form.phMin}   maxValue={form.phMax}   onChangeMin={set('phMin')}   onChangeMax={set('phMax')} />
                <RangePair label="TDS Thresholds (PPM)"   minValue={form.tdsMin}  maxValue={form.tdsMax}  onChangeMin={set('tdsMin')}  onChangeMax={set('tdsMax')} />
                <RangePair label="EC Thresholds (mS/cm)"  minValue={form.ecMin}   maxValue={form.ecMax}   onChangeMin={set('ecMin')}   onChangeMax={set('ecMax')} />
                <RangePair label="Temperature Range (°C)" minValue={form.tempMin} maxValue={form.tempMax} onChangeMin={set('tempMin')} onChangeMax={set('tempMax')} />

                <FormField
                  label="Care Notes (optional)"
                  value={form.careNote}
                  onChangeText={set('careNote')}
                  placeholder="Tips for growing this plant..."
                />

                <TouchableOpacity style={modalStyles.saveBtn} onPress={handleSave} activeOpacity={0.8}>
                  <Text style={modalStyles.saveBtnText}>Add Plant</Text>
                </TouchableOpacity>

                <View style={{ height: spacing.xxxl }} />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#00000088',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '90%',
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
  },
  closeBtn: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
    fontWeight: fontWeights.bold,
  },
  form: {
    padding: spacing.base,
  },
  nameRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  emojiWrap: { width: 72 },
  emojiInput: { textAlign: 'center', fontSize: fontSizes.xl },
  nameWrap: { flex: 1 },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  saveBtnText: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.bold,
    color: colors.background,
  },
});

// ─── ThresholdsScreen ─────────────────────────────────────────────────────────

const ThresholdsScreen = () => {
  const [expandedId, setExpandedId] = useState('thai_chili');
  const [modalVisible, setModalVisible] = useState(false);
  const { data } = useFirebaseData();
  const { customPlants, addCustomPlant, deleteCustomPlant } = useCustomPlants();

  const allPlants = [...PLANTS, ...customPlants];
  const toggle = (id) => setExpandedId((prev) => (prev === id ? null : id));

  const handleDelete = (plant) => {
    Alert.alert(
      'Remove Plant',
      `Remove "${plant.name}" from your custom plants?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => deleteCustomPlant(plant.id) },
      ]
    );
  };

  return (
    <ScreenWrapper>
      <ScreenHeader title="Thresholds" subtitle="Plant reference ranges" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {allPlants.map((plant) => (
          <PlantCard
            key={plant.id}
            plant={plant}
            isExpanded={expandedId === plant.id}
            onToggle={() => toggle(plant.id)}
            liveData={data}
            onDelete={() => handleDelete(plant)}
          />
        ))}

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.addBtnIcon}>＋</Text>
          <Text style={styles.addBtnText}>Add Custom Plant</Text>
        </TouchableOpacity>
      </ScrollView>

      <AddPlantModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSave={addCustomPlant}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary + '55',
    borderStyle: 'dashed',
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
  },
  addBtnIcon: {
    fontSize: fontSizes.lg,
    color: colors.primary,
    lineHeight: fontSizes.lg + 2,
  },
  addBtnText: {
    fontSize: fontSizes.sm,
    color: colors.primary,
    fontWeight: fontWeights.bold,
  },
});

export default ThresholdsScreen;
