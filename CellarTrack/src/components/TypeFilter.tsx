import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { colors, borderRadius, spacing, fontSize } from '../config/theme';
import { ProductType } from '../types';

interface TypeFilterProps {
  selected: string;
  onSelect: (type: string) => void;
}

const TYPES = ['All', 'Wine', 'Liquor', 'Beer', 'Other'];

export default function TypeFilter({ selected, onSelect }: TypeFilterProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.container}>
      {TYPES.map((type) => (
        <TouchableOpacity
          key={type}
          style={[styles.tab, selected === type && styles.tabActive]}
          onPress={() => onSelect(type)}
        >
          <Text style={[styles.tabText, selected === type && styles.tabTextActive]}>
            {type}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: spacing.sm,
  },
  tab: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    marginRight: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.white,
  },
});
