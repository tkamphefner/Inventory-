import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchSessionLocations,
  addLocationToSession,
  completeSession,
  updateCellarFromSession,
} from '../../services/inventoryService';
import { fetchLocations } from '../../services/locationService';
import { supabase } from '../../config/supabase';
import SummaryBar from '../../components/SummaryBar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { SessionLocation, Location, InventorySession } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

export default function SessionDetailScreen({ route, navigation }: any) {
  const { sessionId } = route.params;
  const { business, isAdmin, isReadOnly } = useAuth();
  const [session, setSession] = useState<InventorySession | null>(null);
  const [sessionLocations, setSessionLocations] = useState<SessionLocation[]>([]);
  const [allLocations, setAllLocations] = useState<Location[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [totalValue, setTotalValue] = useState(0);

  const loadData = useCallback(async () => {
    if (!business) return;
    try {
      const [sessData, sLocs, aLocs] = await Promise.all([
        supabase.from('inventory_sessions').select('*').eq('id', sessionId).single(),
        fetchSessionLocations(sessionId),
        fetchLocations(business.id),
      ]);
      setSession(sessData.data);
      setSessionLocations(sLocs);
      setAllLocations(aLocs);

      // Get count totals
      const { data: counts } = await supabase
        .from('session_counts')
        .select('quantity, product:product_id (cost_price)')
        .eq('session_id', sessionId);

      if (counts) {
        setTotalItems(counts.length);
        const val = counts.reduce(
          (sum: number, c: any) => sum + Number(c.quantity) * (c.product?.cost_price || 0),
          0
        );
        setTotalValue(val);
      }
    } catch (err) {
      console.error('Error loading session:', err);
    }
  }, [business, sessionId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const sessionLocationIds = new Set(sessionLocations.map((sl) => sl.location_id));
  const availableLocations = allLocations.filter((l) => !sessionLocationIds.has(l.id));
  const completedCount = sessionLocations.filter((sl) => sl.status === 'complete').length;

  const handleAddLocation = async (locationId: string) => {
    try {
      await addLocationToSession(sessionId, locationId);
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleCompleteSession = async () => {
    try {
      await completeSession(sessionId);
      Alert.alert('Success', 'Session completed successfully');
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleUpdateCellar = () => {
    Alert.alert(
      'Update Cellar',
      'This will replace all live stock quantities with the counts from this session. This cannot be undone. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update Cellar',
          style: 'destructive',
          onPress: async () => {
            try {
              await updateCellarFromSession(sessionId);
              Alert.alert('Success', 'Cellar has been updated with session counts');
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  if (!session) {
    return (
      <View style={styles.loading}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const isCompleted = session.status === 'completed';
  const allLocationsComplete =
    sessionLocations.length > 0 && sessionLocations.every((sl) => sl.status === 'complete');

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
      }
    >
      <Text style={styles.sessionName}>{session.name}</Text>

      <SummaryBar
        items={[
          { label: 'Items Counted', value: totalItems },
          { label: 'Total Value', value: `$${totalValue.toFixed(0)}` },
          { label: 'Locations', value: `${completedCount}/${sessionLocations.length}` },
        ]}
      />

      {/* Session Locations */}
      <Text style={styles.sectionTitle}>Session Locations</Text>
      {sessionLocations.map((sl) => (
        <Card key={sl.id} style={styles.locationCard}>
          <View style={styles.locationRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.locationName}>{sl.location?.name || 'Location'}</Text>
              <Text
                style={[
                  styles.locationStatus,
                  sl.status === 'complete' ? styles.statusGreen : styles.statusYellow,
                ]}
              >
                {sl.status === 'complete' ? 'Complete' : 'Pending'}
              </Text>
            </View>
            {!isCompleted && !isReadOnly && sl.status === 'pending' && (
              <Button
                title="Start"
                onPress={() =>
                  navigation.navigate('LocationCount', {
                    sessionId,
                    sessionLocationId: sl.id,
                    locationId: sl.location_id,
                    locationName: sl.location?.name || 'Location',
                  })
                }
                size="sm"
              />
            )}
            {sl.status === 'complete' && (
              <Ionicons name="checkmark-circle" size={28} color={colors.success} />
            )}
          </View>
        </Card>
      ))}

      {/* Available Locations */}
      {!isCompleted && availableLocations.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Available Locations</Text>
          {availableLocations.map((loc) => (
            <Card key={loc.id} style={styles.locationCard}>
              <View style={styles.locationRow}>
                <Text style={styles.locationName}>{loc.name}</Text>
                {!isReadOnly && (
                  <Button
                    title="Add"
                    onPress={() => handleAddLocation(loc.id)}
                    variant="outline"
                    size="sm"
                  />
                )}
              </View>
            </Card>
          ))}
        </>
      )}

      {/* Complete / Report / Update Cellar */}
      <View style={styles.actions}>
        {!isCompleted && allLocationsComplete && !isReadOnly && (
          <Button
            title="Complete Session"
            onPress={handleCompleteSession}
            size="lg"
          />
        )}

        {isCompleted && (
          <Button
            title="View Report"
            onPress={() => navigation.navigate('SessionReport', { sessionId })}
            size="lg"
          />
        )}

        {isCompleted && isAdmin && (
          <Button
            title="Update Cellar"
            onPress={handleUpdateCellar}
            variant="danger"
            size="lg"
            style={{ marginTop: spacing.sm }}
          />
        )}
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
  sessionName: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.md,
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
  locationCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  locationStatus: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    marginTop: 2,
  },
  statusGreen: {
    color: colors.success,
  },
  statusYellow: {
    color: colors.warning,
  },
  actions: {
    padding: spacing.md,
    marginTop: spacing.md,
  },
});
