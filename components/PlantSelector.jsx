import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors, fontSizes, fontWeights, spacing, borderRadius } from '../constants/theme';
import { PLANTS } from '../constants/thresholds';
import { useCustomPlants } from '../context/CustomPlantsContext';

const PlantSelector = ({ selectedId, onSelect }) => {
  const { customPlants } = useCustomPlants();
  const allPlants = [...PLANTS, ...customPlants];
  return (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.row}
  >
    {allPlants.map((plant) => {
      const selected = plant.id === selectedId;
      return (
        <TouchableOpacity
          key={plant.id}
          onPress={() => onSelect(plant.id)}
          activeOpacity={0.75}
          style={[styles.chip, selected && styles.chipActive]}
        >
          <Text style={styles.emoji}>{plant.emoji}</Text>
          <Text style={[styles.name, selected && styles.nameActive]}>{plant.name}</Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A',
  },
  emoji: { fontSize: 14 },
  name: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    fontWeight: fontWeights.medium,
  },
  nameActive: {
    color: colors.primary,
    fontWeight: fontWeights.bold,
  },
});

export default PlantSelector;
