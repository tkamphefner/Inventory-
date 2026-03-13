import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getVarianceReport } from '../../services/inventoryService';
import SummaryBar from '../../components/SummaryBar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { VarianceReport } from '../../types';
import { colors, spacing, fontSize, borderRadius } from '../../config/theme';

export default function SessionReportScreen({ route }: any) {
  const { sessionId } = route.params;
  const [report, setReport] = useState<VarianceReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getVarianceReport(sessionId)
      .then(setReport)
      .catch((err) => console.error('Error loading report:', err))
      .finally(() => setLoading(false));
  }, [sessionId]);

  const totalExpected = report.reduce((sum, r) => sum + r.expected_quantity, 0);
  const totalActual = report.reduce((sum, r) => sum + r.actual_quantity, 0);
  const totalVariance = report.reduce((sum, r) => sum + r.variance, 0);
  const totalValue = report.reduce(
    (sum, r) => sum + r.actual_quantity * r.product.cost_price,
    0
  );

  // Group by category
  const byCategory = report.reduce((acc, r) => {
    const cat = r.product.category || 'Uncategorized';
    if (!acc[cat]) acc[cat] = { count: 0, value: 0 };
    acc[cat].count += r.actual_quantity;
    acc[cat].value += r.actual_quantity * r.product.cost_price;
    return acc;
  }, {} as Record<string, { count: number; value: number }>);

  const handleExportCSV = () => {
    const headers = 'Product,Category,Type,Size,Expected,Actual,Variance,Variance Value\n';
    const rows = report
      .map(
        (r) =>
          `"${r.product.name}","${r.product.category}","${r.product.type}","${r.product.size}",${r.expected_quantity},${r.actual_quantity},${r.variance},${r.variance_value}`
      )
      .join('\n');
    const csv = headers + rows;

    // In a real app, use expo-file-system + expo-sharing to export
    Alert.alert('Export CSV', 'CSV export generated. In production, this would save/share the file.');
  };

  const handleExportPDF = () => {
    // In a real app, use expo-print to generate PDF
    Alert.alert('Export PDF', 'PDF export generated. In production, this would save/share the file.');
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <Text>Loading report...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Session Report</Text>

      <SummaryBar
        items={[
          { label: 'Expected', value: totalExpected.toFixed(1) },
          { label: 'Actual', value: totalActual.toFixed(1) },
          { label: 'Variance', value: totalVariance.toFixed(1) },
        ]}
      />

      <Card style={styles.valueCard}>
        <Text style={styles.valueLabel}>Total Stock Value</Text>
        <Text style={styles.valueAmount}>${totalValue.toFixed(2)}</Text>
      </Card>

      {/* Category Breakdown */}
      <Text style={styles.sectionTitle}>By Category</Text>
      {Object.entries(byCategory).map(([cat, data]) => (
        <Card key={cat} style={styles.catCard}>
          <View style={styles.catRow}>
            <Text style={styles.catName}>{cat}</Text>
            <View style={styles.catStats}>
              <Text style={styles.catCount}>{data.count.toFixed(1)} units</Text>
              <Text style={styles.catValue}>${data.value.toFixed(2)}</Text>
            </View>
          </View>
        </Card>
      ))}

      {/* Product Variance */}
      <Text style={styles.sectionTitle}>Product Variance</Text>
      {report.map((r) => (
        <Card key={r.product.id} style={styles.varCard}>
          <Text style={styles.varName}>{r.product.name}</Text>
          <Text style={styles.varMeta}>
            {r.product.category} · {r.product.size}
          </Text>
          <View style={styles.varRow}>
            <View>
              <Text style={styles.varLabel}>Expected</Text>
              <Text style={styles.varValue}>{r.expected_quantity.toFixed(2)}</Text>
            </View>
            <View>
              <Text style={styles.varLabel}>Actual</Text>
              <Text style={styles.varValue}>{r.actual_quantity.toFixed(2)}</Text>
            </View>
            <View>
              <Text style={styles.varLabel}>Variance</Text>
              <Text
                style={[
                  styles.varValue,
                  r.variance > 0
                    ? { color: colors.success }
                    : r.variance < 0
                    ? { color: colors.error }
                    : {},
                ]}
              >
                {r.variance > 0 ? '+' : ''}
                {r.variance.toFixed(2)}
              </Text>
            </View>
          </View>
        </Card>
      ))}

      {/* Export Buttons */}
      <View style={styles.exports}>
        <Button
          title="Export to CSV"
          onPress={handleExportCSV}
          variant="outline"
          size="lg"
          style={{ flex: 1 }}
        />
        <Button
          title="Export to PDF"
          onPress={handleExportPDF}
          variant="outline"
          size="lg"
          style={{ flex: 1 }}
        />
      </View>

      <View style={{ height: spacing.xxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  valueCard: {
    margin: spacing.md,
    alignItems: 'center',
  },
  valueLabel: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  valueAmount: {
    fontSize: fontSize.xxxl,
    fontWeight: '800',
    color: colors.primary,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginLeft: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  catCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  catRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  catStats: {
    alignItems: 'flex-end',
  },
  catCount: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text,
  },
  catValue: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  varCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  varName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  varMeta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  varRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  varLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  varValue: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  exports: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.lg,
  },
});
