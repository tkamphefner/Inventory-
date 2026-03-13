import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, borderRadius, spacing, fontSize } from '../config/theme';

interface QuantitySelectorProps {
  fullUnits: number;
  partial: number; // 0, 0.25, 0.50, 0.75
  onFullUnitsChange: (value: number) => void;
  onPartialChange: (value: number) => void;
}

const PARTIAL_OPTIONS = [
  { label: 'None', value: 0 },
  { label: '25%', value: 0.25 },
  { label: '50%', value: 0.50 },
  { label: '75%', value: 0.75 },
];

export default function QuantitySelector({
  fullUnits,
  partial,
  onFullUnitsChange,
  onPartialChange,
}: QuantitySelectorProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Full Bottles</Text>
      <View style={styles.stepper}>
        <TouchableOpacity
          style={styles.stepperButton}
          onPress={() => onFullUnitsChange(Math.max(0, fullUnits - 1))}
        >
          <Text style={styles.stepperText}>-</Text>
        </TouchableOpacity>
        <Text style={styles.stepperValue}>{fullUnits}</Text>
        <TouchableOpacity
          style={styles.stepperButton}
          onPress={() => onFullUnitsChange(fullUnits + 1)}
        >
          <Text style={styles.stepperText}>+</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.label, { marginTop: spacing.md }]}>Partial Bottle</Text>
      <View style={styles.partialRow}>
        {PARTIAL_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.partialOption,
              partial === option.value && styles.partialOptionActive,
            ]}
            onPress={() => onPartialChange(option.value)}
          >
            <Text
              style={[
                styles.partialText,
                partial === option.value && styles.partialTextActive,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total Quantity:</Text>
        <Text style={styles.totalValue}>{(fullUnits + partial).toFixed(2)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  stepperButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperText: {
    fontSize: fontSize.xl,
    color: colors.white,
    fontWeight: '700',
  },
  stepperValue: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.text,
    minWidth: 60,
    textAlign: 'center',
  },
  partialRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  partialOption: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  partialOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  partialText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  partialTextActive: {
    color: colors.white,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  totalValue: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.primary,
  },
});
