import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchSessions } from '../../services/inventoryService';
import { fetchLocations } from '../../services/locationService';
import Card from '../../components/Card';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import { SessionWithDetails, Location } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

export default function InventoryScreen({ navigation }: any) {
  const { business, isAdmin, isReadOnly } = useAuth();
  const [sessions, setSessions] = useState<SessionWithDetails[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadSessions = useCallback(async () => {
    if (!business) return;
    try {
      const data = await fetchSessions(business.id);
      setSessions(data);
    } catch (err) {
      console.error('Error loading sessions:', err);
    }
  }, [business]);

  useFocusEffect(
    useCallback(() => {
      loadSessions();
    }, [loadSessions])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSessions();
    setRefreshing(false);
  };

  const renderSession = ({ item }: { item: SessionWithDetails }) => (
    <Card
      style={styles.sessionCard}
      onPress={() => navigation.navigate('SessionDetail', { sessionId: item.id })}
    >
      <View style={styles.sessionHeader}>
        <Text style={styles.sessionName}>{item.name}</Text>
        <View
          style={[
            styles.statusBadge,
            item.status === 'completed' ? styles.statusComplete : styles.statusProgress,
          ]}
        >
          <Text style={styles.statusText}>
            {item.status === 'completed' ? 'Completed' : 'In Progress'}
          </Text>
        </View>
      </View>
      <Text style={styles.sessionDate}>
        {new Date(item.created_at).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })}
      </Text>
      <View style={styles.sessionStats}>
        <View style={styles.sessionStat}>
          <Text style={styles.statValue}>{item.total_items}</Text>
          <Text style={styles.statLabel}>Items</Text>
        </View>
        <View style={styles.sessionStat}>
          <Text style={styles.statValue}>{item.locations_count}</Text>
          <Text style={styles.statLabel}>Locations</Text>
        </View>
        <View style={styles.sessionStat}>
          <Text style={styles.statValue}>
            {item.locations_completed}/{item.locations_count}
          </Text>
          <Text style={styles.statLabel}>Done</Text>
        </View>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topButtons}>
        {isAdmin && (
          <Button
            title="Manage Locations"
            onPress={() => navigation.navigate('Settings', { screen: 'ManageLocations' })}
            variant="outline"
            size="sm"
          />
        )}
        {!isReadOnly && (
          <Button
            title="Start New Count"
            onPress={() => navigation.navigate('NewSession')}
            size="sm"
          />
        )}
      </View>

      <FlatList
        data={sessions}
        renderItem={renderSession}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="clipboard-outline"
            title="No Inventory Sessions"
            message="Start a new count to track your physical inventory."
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
  topButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  sessionCard: {
    marginBottom: spacing.md,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionName: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  statusComplete: {
    backgroundColor: '#D1FAE5',
  },
  statusProgress: {
    backgroundColor: '#FEF3C7',
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  sessionDate: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  sessionStats: {
    flexDirection: 'row',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sessionStat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.primary,
  },
  statLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
