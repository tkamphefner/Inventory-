import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { createSession } from '../../services/inventoryService';
import { fetchLocations } from '../../services/locationService';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { Location } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

export default function NewSessionScreen({ navigation }: any) {
  const { business } = useAuth();
  const [name, setName] = useState('');
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocationIds, setSelectedLocationIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (business) {
      fetchLocations(business.id).then(setLocations);
    }
  }, [business]);

  const toggleLocation = (id: string) => {
    setSelectedLocationIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCreate = async () => {
    if (!business) return;
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a session name');
      return;
    }
    if (selectedLocationIds.size === 0) {
      Alert.alert('Error', 'Please select at least one location');
      return;
    }

    setLoading(true);
    try {
      const session = await createSession(
        business.id,
        name.trim(),
        Array.from(selectedLocationIds)
      );
      navigation.replace('SessionDetail', { sessionId: session.id });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not create session');
    }
    setLoading(false);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Start New Inventory Count</Text>

      <View style={styles.form}>
        <Input
          label="Session Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. March 2026"
        />

        <Text style={styles.sectionLabel}>Select Locations to Count</Text>
        {locations.map((loc) => {
          const selected = selectedLocationIds.has(loc.id);
          return (
            <TouchableOpacity
              key={loc.id}
              style={[styles.locationItem, selected && styles.locationSelected]}
              onPress={() => toggleLocation(loc.id)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={selected ? 'checkbox' : 'square-outline'}
                size={24}
                color={selected ? colors.primary : colors.textLight}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.locationName}>{loc.name}</Text>
                {loc.description && (
                  <Text style={styles.locationDesc}>{loc.description}</Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        <Button
          title="Create Session"
          onPress={handleCreate}
          loading={loading}
          size="lg"
          style={{ marginTop: spacing.lg }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  form: {
    padding: spacing.lg,
  },
  sectionLabel: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    ...shadows.sm,
  },
  locationSelected: {
    borderColor: colors.primary,
    backgroundColor: '#F0EFFE',
  },
  locationName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  locationDesc: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
