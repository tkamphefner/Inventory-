import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { colors, borderRadius, spacing, fontSize } from '../config/theme';
import { Location } from '../types';

interface LocationPickerProps {
  locations: Location[];
  selectedId: string | null;
  onSelect: (locationId: string | null) => void;
  showAll?: boolean;
}

export default function LocationPicker({
  locations,
  selectedId,
  onSelect,
  showAll = true,
}: LocationPickerProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.container}>
      {showAll && (
        <TouchableOpacity
          style={[styles.chip, selectedId === null && styles.chipActive]}
          onPress={() => onSelect(null)}
        >
          <Text style={[styles.chipText, selectedId === null && styles.chipTextActive]}>
            All Locations
          </Text>
        </TouchableOpacity>
      )}
      {locations.map((loc) => (
        <TouchableOpacity
          key={loc.id}
          style={[styles.chip, selectedId === loc.id && styles.chipActive]}
          onPress={() => onSelect(loc.id)}
        >
          <Text style={[styles.chipText, selectedId === loc.id && styles.chipTextActive]}>
            {loc.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
  },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    marginRight: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.white,
  },
});
