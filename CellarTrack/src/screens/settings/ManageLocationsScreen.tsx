import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchLocations, createLocation, updateLocation, deleteLocation } from '../../services/locationService';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { Location } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

export default function ManageLocationsScreen() {
  const { business, isAdmin } = useAuth();
  const [locations, setLocations] = useState<Location[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [adding, setAdding] = useState(false);

  const loadLocations = useCallback(async () => {
    if (!business) return;
    const data = await fetchLocations(business.id);
    setLocations(data);
  }, [business]);

  useFocusEffect(
    useCallback(() => {
      loadLocations();
    }, [loadLocations])
  );

  const handleAdd = async () => {
    if (!business || !newName.trim()) {
      Alert.alert('Error', 'Location name is required');
      return;
    }
    setAdding(true);
    try {
      await createLocation(business.id, newName.trim(), newDesc.trim() || undefined);
      setNewName('');
      setNewDesc('');
      setShowAdd(false);
      loadLocations();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
    setAdding(false);
  };

  const handleDelete = (loc: Location) => {
    Alert.alert('Delete Location', `Delete "${loc.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const result = await deleteLocation(loc.id);
          if (result.error) {
            Alert.alert('Error', result.error);
          } else {
            loadLocations();
          }
        },
      },
    ]);
  };

  const handleRename = (loc: Location) => {
    // Alert.prompt is iOS-only; provide a fallback
    if (Platform.OS === 'ios') {
      (Alert as any).prompt(
        'Rename Location',
        'Enter a new name:',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Save',
            onPress: async (newNameVal?: string) => {
              if (newNameVal?.trim()) {
                await updateLocation(loc.id, { name: newNameVal.trim() });
                loadLocations();
              }
            },
          },
        ],
        'plain-text',
        loc.name
      );
    } else {
      Alert.alert('Rename', 'To rename a location on this platform, please use the web dashboard.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Locations</Text>
        {isAdmin && (
          <Button
            title={showAdd ? 'Cancel' : 'Add Location'}
            onPress={() => setShowAdd(!showAdd)}
            variant={showAdd ? 'outline' : 'primary'}
            size="sm"
          />
        )}
      </View>

      {showAdd && (
        <Card style={styles.addCard}>
          <Input
            label="Location Name"
            value={newName}
            onChangeText={setNewName}
            placeholder="e.g. Main Bar, Wine Cellar"
          />
          <Input
            label="Description (Optional)"
            value={newDesc}
            onChangeText={setNewDesc}
            placeholder="e.g. Ground floor bar area"
          />
          <Button title="Add Location" onPress={handleAdd} loading={adding} />
        </Card>
      )}

      <FlatList
        data={locations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card style={styles.locationCard}>
            <View style={styles.locationRow}>
              <Ionicons name="location" size={24} color={colors.primary} />
              <View style={styles.locationInfo}>
                <Text style={styles.locationName}>{item.name}</Text>
                {item.description && (
                  <Text style={styles.locationDesc}>{item.description}</Text>
                )}
              </View>
              {isAdmin && (
                <View style={styles.actions}>
                  <TouchableOpacity onPress={() => handleRename(item)} style={styles.actionBtn}>
                    <Ionicons name="pencil-outline" size={18} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
                    <Ionicons name="trash-outline" size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
  },
  addCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  locationCard: {
    marginBottom: spacing.sm,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationInfo: {
    flex: 1,
    marginLeft: spacing.md,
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
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtn: {
    padding: spacing.sm,
  },
});
