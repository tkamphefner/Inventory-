import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchMovements } from '../../services/stockService';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import TypeFilter from '../../components/TypeFilter';
import { Movement } from '../../types';
import { colors, spacing, fontSize, borderRadius } from '../../config/theme';

const ACTION_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  check_in: { label: 'Check In', icon: 'add-circle', color: colors.success },
  check_out: { label: 'Check Out', icon: 'remove-circle', color: colors.error },
  transfer: { label: 'Transfer', icon: 'swap-horizontal', color: colors.primary },
  bulk_update: { label: 'Bulk Update', icon: 'refresh-circle', color: colors.warning },
};

export default function MovementHistoryScreen() {
  const { business } = useAuth();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');

  const loadMovements = async () => {
    if (!business) return;
    try {
      const data = await fetchMovements(business.id);
      setMovements(data);
    } catch (err) {
      console.error('Error loading movements:', err);
    }
  };

  useEffect(() => {
    loadMovements();
  }, [business]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMovements();
    setRefreshing(false);
  };

  const FILTER_OPTIONS = ['All', 'Check In', 'Check Out', 'Transfer', 'Bulk Update'];
  const filterMap: Record<string, string> = {
    'Check In': 'check_in',
    'Check Out': 'check_out',
    Transfer: 'transfer',
    'Bulk Update': 'bulk_update',
  };

  const filtered =
    filter === 'All'
      ? movements
      : movements.filter((m) => m.action_type === filterMap[filter]);

  const renderMovement = ({ item }: { item: Movement }) => {
    const action = ACTION_LABELS[item.action_type] || ACTION_LABELS.check_in;
    const date = new Date(item.created_at);

    return (
      <Card style={styles.card}>
        <View style={styles.row}>
          <Ionicons name={action.icon as any} size={28} color={action.color} />
          <View style={styles.info}>
            <Text style={styles.actionLabel}>{action.label}</Text>
            <Text style={styles.productName}>
              {(item.product as any)?.name || 'Product'}
            </Text>
            <Text style={styles.meta}>
              {item.action_type === 'transfer'
                ? `${(item.from_location as any)?.name || '?'} → ${(item.to_location as any)?.name || '?'}`
                : item.action_type === 'check_in'
                ? `→ ${(item.to_location as any)?.name || '?'}`
                : `← ${(item.from_location as any)?.name || '?'}`}
            </Text>
            {item.notes && <Text style={styles.notes}>{item.notes}</Text>}
          </View>
          <View style={styles.right}>
            <Text style={[styles.quantity, { color: action.color }]}>
              {item.action_type === 'check_out' ? '-' : '+'}
              {Number(item.quantity).toFixed(2)}
            </Text>
            <Text style={styles.date}>
              {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </Text>
            <Text style={styles.time}>
              {date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </Text>
            <Text style={styles.userName}>{(item.user as any)?.name || ''}</Text>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterSection}>
        <TypeFilter
          selected={filter}
          onSelect={setFilter}
        />
      </View>

      <FlatList
        data={filtered}
        renderItem={renderMovement}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="swap-horizontal-outline"
            title="No Movements"
            message="Stock movements will appear here as they happen."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  filterSection: {
    paddingHorizontal: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  info: {
    flex: 1,
  },
  actionLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  productName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
    marginTop: 2,
  },
  meta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  notes: {
    fontSize: fontSize.xs,
    color: colors.textLight,
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },
  right: {
    alignItems: 'flex-end',
  },
  quantity: {
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  date: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  time: {
    fontSize: fontSize.xs,
    color: colors.textLight,
  },
  userName: {
    fontSize: fontSize.xs,
    color: colors.textLight,
    marginTop: 2,
  },
});
