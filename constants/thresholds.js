export const PLANTS = [
  {
    id: 'thai_chili',
    name: 'Thai Chili',
    emoji: '🌶️',
    isActive: true,
    badge: 'Currently Growing',
    careNote: 'Prefers warm temperatures and consistent nutrient levels.',
    thresholds: {
      ph: { min: 5.5, max: 6.5, label: 'pH Range' },
      tds: { min: 1400, max: 1750, label: 'TDS (PPM)' },
      ec: { min: 2.0, max: 2.5, label: 'EC (mS/cm)' },
      temperature: { min: 22, max: 30, label: 'Temp (°C)' },
    },
  },
  {
    id: 'lettuce',
    name: 'Lettuce',
    emoji: '🥬',
    isActive: false,
    badge: null,
    careNote: 'Thrives in cooler temps; keep pH stable for crisp leaves.',
    thresholds: {
      ph: { min: 5.5, max: 6.0, label: 'pH Range' },
      tds: { min: 560, max: 840, label: 'TDS (PPM)' },
      ec: { min: 0.8, max: 1.2, label: 'EC (mS/cm)' },
      temperature: { min: 16, max: 24, label: 'Temp (°C)' },
    },
  },
  {
    id: 'basil',
    name: 'Basil',
    emoji: '🌿',
    isActive: false,
    badge: null,
    careNote: 'Sensitive to cold; maintain higher EC for aromatic oils.',
    thresholds: {
      ph: { min: 5.5, max: 6.5, label: 'pH Range' },
      tds: { min: 700, max: 1120, label: 'TDS (PPM)' },
      ec: { min: 1.0, max: 1.6, label: 'EC (mS/cm)' },
      temperature: { min: 18, max: 28, label: 'Temp (°C)' },
    },
  },
  {
    id: 'tomato',
    name: 'Tomato',
    emoji: '🍅',
    isActive: false,
    badge: null,
    careNote: 'Heavy feeder; increase TDS at fruiting stage.',
    thresholds: {
      ph: { min: 5.5, max: 6.5, label: 'pH Range' },
      tds: { min: 1400, max: 3500, label: 'TDS (PPM)' },
      ec: { min: 2.0, max: 3.5, label: 'EC (mS/cm)' },
      temperature: { min: 18, max: 26, label: 'Temp (°C)' },
    },
  },
];

export const getPlantById = (id) => PLANTS.find((p) => p.id === id) || PLANTS[0];

export const getActivePlant = () => PLANTS.find((p) => p.isActive) || PLANTS[0];

export const getSensorStatus = (value, thresholds) => {
  if (value === null || value === undefined) return 'unknown';
  if (thresholds.min === null || thresholds.max === null) return 'unknown';
  const range = thresholds.max - thresholds.min;
  const buffer = range * 0.1;
  if (value < thresholds.min - buffer || value > thresholds.max + buffer) return 'danger';
  if (value < thresholds.min || value > thresholds.max) return 'warning';
  return 'normal';
};
