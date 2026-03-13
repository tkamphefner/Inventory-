import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  FlatList,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchSessionCounts,
  addSessionCount,
  markLocationComplete,
} from '../../services/inventoryService';
import { fetchProducts } from '../../services/productService';
import { getStockForLocation } from '../../services/stockService';
import SummaryBar from '../../components/SummaryBar';
import Button from '../../components/Button';
import Card from '../../components/Card';
import SearchBar from '../../components/SearchBar';
import QuantitySelector from '../../components/QuantitySelector';
import { SessionCount, Product } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

export default function LocationCountScreen({ route, navigation }: any) {
  const { sessionId, sessionLocationId, locationId, locationName } = route.params;
  const { business } = useAuth();
  const [counts, setCounts] = useState<SessionCount[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentStock, setCurrentStock] = useState(0);
  const [fullUnits, setFullUnits] = useState(0);
  const [partial, setPartial] = useState(0);

  const loadData = useCallback(async () => {
    if (!business) return;
    const [c, p] = await Promise.all([
      fetchSessionCounts(sessionId, locationId),
      fetchProducts(business.id),
    ]);
    setCounts(c);
    setProducts(p);
  }, [business, sessionId, locationId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (selectedProduct) {
      getStockForLocation(selectedProduct.id, locationId).then(setCurrentStock);
    }
  }, [selectedProduct, locationId]);

  const totalItemsCounted = counts.length;
  const totalValue = counts.reduce(
    (sum, c) => sum + Number(c.quantity) * (c.product?.cost_price || 0),
    0
  );

  const filteredProducts = search
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.category.toLowerCase().includes(search.toLowerCase())
      )
    : [];

  const handleAddCount = async () => {
    if (!selectedProduct) return;
    const quantity = Number((fullUnits + partial).toFixed(2));
    if (quantity <= 0) {
      Alert.alert('Error', 'Quantity must be greater than 0');
      return;
    }
    try {
      await addSessionCount(sessionId, locationId, selectedProduct.id, quantity);
      setSelectedProduct(null);
      setFullUnits(0);
      setPartial(0);
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleMarkComplete = () => {
    Alert.alert(
      'Mark Complete',
      `Mark ${locationName} as complete? You won't be able to add more items after this.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Complete',
          onPress: async () => {
            try {
              await markLocationComplete(sessionLocationId);
              navigation.goBack();
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  // Product selection / counting view
  if (selectedProduct) {
    return (
      <ScrollView style={styles.container}>
        <Card style={styles.card}>
          <Text style={styles.productName}>{selectedProduct.name}</Text>
          <Text style={styles.productMeta}>
            {selectedProduct.category} · {selectedProduct.size}
          </Text>
          <Text style={styles.currentStockLabel}>
            Current Stock: {currentStock.toFixed(2)} units
          </Text>
        </Card>

        <Card style={styles.card}>
          <QuantitySelector
            fullUnits={fullUnits}
            partial={partial}
            onFullUnitsChange={setFullUnits}
            onPartialChange={setPartial}
          />
        </Card>

        <View style={styles.actions}>
          <Button title="Add to Location" onPress={handleAddCount} size="lg" />
          <Button
            title="Cancel"
            onPress={() => {
              setSelectedProduct(null);
              setFullUnits(0);
              setPartial(0);
            }}
            variant="outline"
            size="lg"
            style={{ marginTop: spacing.sm }}
          />
        </View>
      </ScrollView>
    );
  }

  // Search view
  if (showSearch) {
    return (
      <View style={styles.container}>
        <View style={styles.searchSection}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search products..." />
        </View>
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.md }}
          renderItem={({ item }) => (
            <Card
              style={styles.productItem}
              onPress={() => {
                setSelectedProduct(item);
                setShowSearch(false);
                setSearch('');
              }}
            >
              <Text style={styles.productItemName}>{item.name}</Text>
              <Text style={styles.productItemMeta}>
                {item.type} · {item.category}
              </Text>
            </Card>
          )}
        />
        <Button
          title="Cancel"
          onPress={() => {
            setShowSearch(false);
            setSearch('');
          }}
          variant="outline"
          style={{ margin: spacing.md }}
        />
      </View>
    );
  }

  // Main location count view
  return (
    <View style={styles.container}>
      <Text style={styles.locationTitle}>{locationName}</Text>

      <SummaryBar
        items={[
          { label: 'Items Counted', value: totalItemsCounted },
          { label: 'Total Value', value: `$${totalValue.toFixed(0)}` },
        ]}
      />

      <View style={styles.scanButtons}>
        <Button
          title="Scan Product"
          onPress={() => {
            // Barcode scanner - falls back to manual search on web
            setShowSearch(true);
          }}
          variant="outline"
          size="lg"
          style={{ flex: 1 }}
        />
        <Button
          title="Manual Search"
          onPress={() => setShowSearch(true)}
          size="lg"
          style={{ flex: 1 }}
        />
      </View>

      <FlatList
        data={counts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.countsList}
        renderItem={({ item }) => (
          <Card style={styles.countItem}>
            <View style={styles.countRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.countName}>{item.product?.name || 'Product'}</Text>
                <Text style={styles.countMeta}>
                  {item.product?.category} · {item.product?.size}
                </Text>
              </View>
              <Text style={styles.countQty}>{Number(item.quantity).toFixed(2)}</Text>
            </View>
          </Card>
        )}
        ListFooterComponent={
          <Button
            title="Mark Location Complete"
            onPress={handleMarkComplete}
            variant="danger"
            size="lg"
            style={{ margin: spacing.md }}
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
  locationTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  scanButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  card: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  productName: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
  },
  productMeta: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  currentStockLabel: {
    fontSize: fontSize.sm,
    color: colors.primary,
    marginTop: spacing.sm,
    fontWeight: '500',
  },
  actions: {
    padding: spacing.md,
    marginTop: spacing.md,
  },
  searchSection: {
    padding: spacing.md,
  },
  productItem: {
    marginBottom: spacing.sm,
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
  countsList: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  countItem: {
    marginBottom: spacing.sm,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  countMeta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  countQty: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.primary,
  },
});
