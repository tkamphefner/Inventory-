import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchProducts } from '../../services/productService';
import { fetchLocations } from '../../services/locationService';
import SummaryBar from '../../components/SummaryBar';
import SearchBar from '../../components/SearchBar';
import TypeFilter from '../../components/TypeFilter';
import LocationPicker from '../../components/LocationPicker';
import EmptyState from '../../components/EmptyState';
import { ProductWithStock, Location } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

export default function CellarScreen({ navigation }: any) {
  const { business, isAdmin } = useAuth();
  const [products, setProducts] = useState<ProductWithStock[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!business) return;
    try {
      const [prods, locs] = await Promise.all([
        fetchProducts(business.id),
        fetchLocations(business.id),
      ]);
      setProducts(prods);
      setLocations(locs);
    } catch (err) {
      console.error('Error loading cellar:', err);
    }
  }, [business]);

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

  const filtered = products.filter((p) => {
    if (typeFilter !== 'All' && p.type !== typeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !p.name.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !(p.distributor || '').toLowerCase().includes(q)
      )
        return false;
    }
    return true;
  });

  const totalUnits = filtered.reduce((sum, p) => sum + p.total_quantity, 0);
  const totalValue = filtered.reduce((sum, p) => sum + p.total_value, 0);

  const formatCurrency = (val: number) =>
    '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Wine': return colors.wine;
      case 'Liquor': return colors.liquor;
      case 'Beer': return colors.beer;
      default: return colors.other;
    }
  };

  const renderProduct = ({ item }: { item: ProductWithStock }) => (
    <TouchableOpacity
      style={styles.productRow}
      onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
      activeOpacity={0.7}
    >
      <View style={[styles.typeIndicator, { backgroundColor: getTypeColor(item.type) }]} />
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.productMeta}>
          {item.category} {item.size ? `· ${item.size}` : ''}
        </Text>
      </View>
      <View style={styles.productStats}>
        <Text style={styles.productQty}>{item.total_quantity.toFixed(2)} units</Text>
        <Text style={styles.productValue}>{formatCurrency(item.total_value)}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <SummaryBar
        items={[
          { label: 'Total Units', value: totalUnits.toFixed(1) },
          { label: 'Total Value', value: formatCurrency(totalValue) },
          { label: 'Products', value: filtered.length },
        ]}
      />

      <View style={styles.filters}>
        <LocationPicker
          locations={locations}
          selectedId={locationFilter}
          onSelect={setLocationFilter}
        />
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search products..." />
        <TypeFilter selected={typeFilter} onSelect={setTypeFilter} />
      </View>

      <FlatList
        data={filtered}
        renderItem={renderProduct}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="wine-outline"
            title="No Products Yet"
            message="Add your first product to start tracking your inventory."
          />
        }
      />

      {isAdmin && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('AddProduct')}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={28} color={colors.white} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  filters: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: 100,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  typeIndicator: {
    width: 4,
    height: 40,
    borderRadius: 2,
    marginRight: spacing.md,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  productMeta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  productStats: {
    alignItems: 'flex-end',
    marginRight: spacing.sm,
  },
  productQty: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text,
  },
  productValue: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});
