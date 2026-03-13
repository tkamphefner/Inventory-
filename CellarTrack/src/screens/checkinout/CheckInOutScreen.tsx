import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchProducts, lookupBarcode } from '../../services/productService';
import { fetchLocations } from '../../services/locationService';
import { checkIn, checkOut, transfer, getStockForLocation } from '../../services/stockService';
import Button from '../../components/Button';
import Card from '../../components/Card';
import SearchBar from '../../components/SearchBar';
import QuantitySelector from '../../components/QuantitySelector';
import { Product, Location } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

type ActionMode = 'select' | 'check_in' | 'check_out' | 'transfer';

export default function CheckInOutScreen({ route }: any) {
  const { business, user, isReadOnly } = useAuth();
  const preselectedProductId = route?.params?.preselectedProductId;

  const [mode, setMode] = useState<ActionMode>('select');
  const [locations, setLocations] = useState<Location[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [fromLocation, setFromLocation] = useState<Location | null>(null);
  const [toLocation, setToLocation] = useState<Location | null>(null);
  const [fullUnits, setFullUnits] = useState(0);
  const [partial, setPartial] = useState(0);
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState<'dest' | 'from' | 'to' | null>(null);
  const [currentStock, setCurrentStock] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!business) return;
    const [prods, locs] = await Promise.all([
      fetchProducts(business.id),
      fetchLocations(business.id),
    ]);
    setProducts(prods);
    setLocations(locs);
  }, [business]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    if (preselectedProductId && products.length > 0) {
      const p = products.find((pr) => pr.id === preselectedProductId);
      if (p) {
        setSelectedProduct(p);
        setMode('check_in');
      }
    }
  }, [preselectedProductId, products]);

  useEffect(() => {
    const loadStock = async () => {
      if (selectedProduct && (selectedLocation || fromLocation)) {
        const locId = mode === 'transfer' ? fromLocation?.id : selectedLocation?.id;
        if (locId) {
          const qty = await getStockForLocation(selectedProduct.id, locId);
          setCurrentStock(qty);
        }
      }
    };
    loadStock();
  }, [selectedProduct, selectedLocation, fromLocation, mode]);

  const resetForm = () => {
    setMode('select');
    setSelectedProduct(null);
    setSelectedLocation(null);
    setFromLocation(null);
    setToLocation(null);
    setFullUnits(0);
    setPartial(0);
    setNotes('');
    setSearch('');
    setShowProductSearch(false);
    setShowLocationPicker(null);
    setCurrentStock(null);
  };

  const quantity = Number((fullUnits + partial).toFixed(2));

  const handleConfirm = async () => {
    if (!business || !user || !selectedProduct || quantity <= 0) {
      Alert.alert('Error', 'Please select a product and enter a quantity');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'check_in') {
        if (!selectedLocation) {
          Alert.alert('Error', 'Please select a location');
          setLoading(false);
          return;
        }
        await checkIn(business.id, selectedProduct.id, selectedLocation.id, quantity, user.id, notes || undefined);
        Alert.alert('Success', `Checked in ${quantity} units of ${selectedProduct.name}`);
      } else if (mode === 'check_out') {
        if (!selectedLocation) {
          Alert.alert('Error', 'Please select a location');
          setLoading(false);
          return;
        }
        const result = await checkOut(business.id, selectedProduct.id, selectedLocation.id, quantity, user.id, notes || undefined);
        if (result.warning) {
          Alert.alert('Warning', result.warning);
          setLoading(false);
          return;
        }
        Alert.alert('Success', `Checked out ${quantity} units of ${selectedProduct.name}`);
      } else if (mode === 'transfer') {
        if (!fromLocation || !toLocation) {
          Alert.alert('Error', 'Please select both source and destination locations');
          setLoading(false);
          return;
        }
        const result = await transfer(
          business.id,
          selectedProduct.id,
          fromLocation.id,
          toLocation.id,
          quantity,
          user.id,
          notes || undefined
        );
        if (result.warning) {
          Alert.alert('Warning', result.warning);
          setLoading(false);
          return;
        }
        Alert.alert('Success', `Transferred ${quantity} units of ${selectedProduct.name}`);
      }
      resetForm();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Operation failed');
    }
    setLoading(false);
  };

  const filteredProducts = search
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.category.toLowerCase().includes(search.toLowerCase())
      )
    : products;

  if (isReadOnly) {
    return (
      <View style={styles.centered}>
        <Ionicons name="lock-closed-outline" size={48} color={colors.textLight} />
        <Text style={styles.readOnlyText}>Your account is in read-only mode.</Text>
        <Text style={styles.readOnlySubtext}>Contact your admin to restore access.</Text>
      </View>
    );
  }

  if (mode === 'select') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>What would you like to do?</Text>
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={styles.actionTile}
            onPress={() => setMode('check_in')}
            activeOpacity={0.7}
          >
            <Ionicons name="add-circle-outline" size={48} color={colors.success} />
            <Text style={styles.actionText}>Check In</Text>
            <Text style={styles.actionDesc}>Add stock to a location</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionTile}
            onPress={() => setMode('check_out')}
            activeOpacity={0.7}
          >
            <Ionicons name="remove-circle-outline" size={48} color={colors.error} />
            <Text style={styles.actionText}>Check Out</Text>
            <Text style={styles.actionDesc}>Remove stock from a location</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionTile, { width: '93%' }]}
            onPress={() => setMode('transfer')}
            activeOpacity={0.7}
          >
            <Ionicons name="swap-horizontal-outline" size={48} color={colors.primary} />
            <Text style={styles.actionText}>Transfer</Text>
            <Text style={styles.actionDesc}>Move stock between locations</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Location picker overlay
  if (showLocationPicker) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>
          {showLocationPicker === 'from'
            ? 'Select Source Location'
            : showLocationPicker === 'to'
            ? 'Select Destination Location'
            : 'Select Location'}
        </Text>
        {locations.map((loc) => {
          const disabled =
            showLocationPicker === 'to' && fromLocation?.id === loc.id;
          return (
            <TouchableOpacity
              key={loc.id}
              style={[styles.locationItem, disabled && styles.locationDisabled]}
              onPress={() => {
                if (disabled) return;
                if (showLocationPicker === 'dest') setSelectedLocation(loc);
                else if (showLocationPicker === 'from') setFromLocation(loc);
                else if (showLocationPicker === 'to') setToLocation(loc);
                setShowLocationPicker(null);
              }}
              disabled={disabled}
            >
              <Ionicons name="location-outline" size={24} color={disabled ? colors.textLight : colors.primary} />
              <View>
                <Text style={[styles.locationName, disabled && { color: colors.textLight }]}>
                  {loc.name}
                </Text>
                {loc.description && (
                  <Text style={styles.locationDesc}>{loc.description}</Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
        <Button title="Cancel" onPress={() => setShowLocationPicker(null)} variant="outline" style={{ marginTop: spacing.md, marginHorizontal: spacing.md }} />
      </View>
    );
  }

  // Product search overlay
  if (showProductSearch) {
    return (
      <View style={styles.container}>
        <View style={styles.searchSection}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search products..." />
        </View>
        <ScrollView style={styles.productList}>
          {filteredProducts.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.productItem}
              onPress={() => {
                setSelectedProduct(p);
                setShowProductSearch(false);
                setSearch('');
              }}
            >
              <Text style={styles.productItemName}>{p.name}</Text>
              <Text style={styles.productItemMeta}>
                {p.type} · {p.category} {p.size ? `· ${p.size}` : ''}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <Button title="Cancel" onPress={() => { setShowProductSearch(false); setSearch(''); }} variant="outline" style={{ margin: spacing.md }} />
      </View>
    );
  }

  // Main form
  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <TouchableOpacity onPress={resetForm}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {mode === 'check_in' ? 'Check In' : mode === 'check_out' ? 'Check Out' : 'Transfer'}
        </Text>
      </View>

      {/* Location Selection */}
      {mode === 'transfer' ? (
        <>
          <Card style={styles.card}>
            <Text style={styles.cardLabel}>From Location</Text>
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setShowLocationPicker('from')}
            >
              <Text style={fromLocation ? styles.selectorValue : styles.selectorPlaceholder}>
                {fromLocation?.name || 'Select source location'}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>
          </Card>
          <Card style={styles.card}>
            <Text style={styles.cardLabel}>To Location</Text>
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setShowLocationPicker('to')}
            >
              <Text style={toLocation ? styles.selectorValue : styles.selectorPlaceholder}>
                {toLocation?.name || 'Select destination location'}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>
          </Card>
        </>
      ) : (
        <Card style={styles.card}>
          <Text style={styles.cardLabel}>
            {mode === 'check_in' ? 'Destination Location' : 'Location'}
          </Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowLocationPicker('dest')}
          >
            <Text style={selectedLocation ? styles.selectorValue : styles.selectorPlaceholder}>
              {selectedLocation?.name || 'Select a location'}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
          </TouchableOpacity>
        </Card>
      )}

      {/* Product Selection */}
      <Card style={styles.card}>
        <Text style={styles.cardLabel}>Product</Text>
        <TouchableOpacity
          style={styles.selector}
          onPress={() => setShowProductSearch(true)}
        >
          <Text style={selectedProduct ? styles.selectorValue : styles.selectorPlaceholder}>
            {selectedProduct?.name || 'Search or scan product'}
          </Text>
          <Ionicons name="search" size={18} color={colors.textLight} />
        </TouchableOpacity>
        {currentStock !== null && selectedProduct && (
          <Text style={styles.currentStock}>
            Current stock at this location: {currentStock.toFixed(2)} units
          </Text>
        )}
      </Card>

      {/* Quantity */}
      {selectedProduct && (
        <Card style={styles.card}>
          <QuantitySelector
            fullUnits={fullUnits}
            partial={partial}
            onFullUnitsChange={setFullUnits}
            onPartialChange={setPartial}
          />
        </Card>
      )}

      {/* Notes */}
      {selectedProduct && (
        <Card style={styles.card}>
          <Text style={styles.cardLabel}>Notes (Optional)</Text>
          <TextInput
            style={styles.notesInput}
            value={notes}
            onChangeText={setNotes}
            placeholder="Add any notes..."
            placeholderTextColor={colors.textLight}
            multiline
          />
        </Card>
      )}

      {/* Confirm */}
      {selectedProduct && quantity > 0 && (
        <View style={styles.confirmSection}>
          <Button
            title="Confirm"
            onPress={handleConfirm}
            loading={loading}
            size="lg"
          />
        </View>
      )}

      <View style={{ height: spacing.xxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  readOnlyText: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
  },
  readOnlySubtext: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  actionTile: {
    width: '45%',
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.md,
  },
  actionText: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  actionDesc: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  headerTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
  },
  card: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  cardLabel: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectorValue: {
    fontSize: fontSize.md,
    color: colors.text,
    fontWeight: '500',
  },
  selectorPlaceholder: {
    fontSize: fontSize.md,
    color: colors.textLight,
  },
  currentStock: {
    fontSize: fontSize.xs,
    color: colors.primary,
    marginTop: spacing.sm,
  },
  notesInput: {
    fontSize: fontSize.md,
    color: colors.text,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  confirmSection: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  searchSection: {
    padding: spacing.md,
  },
  productList: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  productItem: {
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  productItemName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  productItemMeta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.white,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: borderRadius.md,
    ...shadows.sm,
  },
  locationDisabled: {
    opacity: 0.5,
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
