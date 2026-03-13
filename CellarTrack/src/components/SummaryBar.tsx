import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, borderRadius, spacing, fontSize, shadows } from '../config/theme';

interface SummaryItem {
  label: string;
  value: string | number;
}

interface SummaryBarProps {
  items: SummaryItem[];
}

export default function SummaryBar({ items }: SummaryBarProps) {
  return (
    <View style={styles.container}>
      {items.map((item, index) => (
        <View key={index} style={[styles.item, index < items.length - 1 && styles.itemBorder]}>
          <Text style={styles.value}>{item.value}</Text>
          <Text style={styles.label}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    ...shadows.md,
  },
  item: {
    flex: 1,
    alignItems: 'center',
  },
  itemBorder: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.3)',
  },
  value: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.white,
  },
  label: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
});
