import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchProductWithStock, addBarcode, removeBarcode } from '../../services/productService';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ProductWithStock } from '../../types';
import { colors, spacing, fontSize, borderRadius } from '../../config/theme';

export default function ProductDetailScreen({ route, navigation }: any) {
  const { productId } = route.params;
  const { isAdmin } = useAuth();
  const [product, setProduct] = useState<ProductWithStock | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [newBarcode, setNewBarcode] = useState('');
  const [showBarcodeInput, setShowBarcodeInput] = useState(false);

  const loadProduct = useCallback(async () => {
    try {
      const p = await fetchProductWithStock(productId);
      setProduct(p);
    } catch (err) {
      console.error('Error loading product:', err);
    }
  }, [productId]);

  useFocusEffect(
    useCallback(() => {
      loadProduct();
    }, [loadProduct])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProduct();
    setRefreshing(false);
  };

  const handleAddBarcode = async () => {
    if (!newBarcode.trim()) return;
    try {
      await addBarcode(productId, newBarcode.trim());
      setNewBarcode('');
      setShowBarcodeInput(false);
      loadProduct();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not add barcode');
    }
  };

  const handleRemoveBarcode = (barcodeId: string) => {
    Alert.alert('Remove Barcode', 'Are you sure you want to remove this barcode?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeBarcode(barcodeId);
            loadProduct();
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  };

  if (!product) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const fullUnits = Math.floor(product.total_quantity);
  const partialPct = Math.round((product.total_quantity - fullUnits) * 100);
  const formatCurrency = (val: number) =>
    '$' + val.toFixed(2);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <Card style={styles.headerCard}>
        <Text style={styles.productName}>{product.name}</Text>
        <View style={styles.badges}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{product.type}</Text>
          </View>
          {product.category ? (
            <View style={[styles.badge, styles.badgeSecondary]}>
              <Text style={styles.badgeTextSecondary}>{product.category}</Text>
            </View>
          ) : null}
          {product.size ? (
            <View style={[styles.badge, styles.badgeSecondary]}>
              <Text style={styles.badgeTextSecondary}>{product.size}</Text>
            </View>
          ) : null}
        </View>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Current Stock</Text>
        <Text style={styles.stockValue}>
          {fullUnits} bottles{partialPct > 0 ? ` + ${partialPct}%` : ''}
        </Text>
        <Text style={styles.stockSubtext}>
          {product.total_quantity.toFixed(2)} total units
        </Text>

        {product.stock_by_location && product.stock_by_location.length > 0 && (
          <View style={styles.locationBreakdown}>
            {product.stock_by_location.map((s) => (
              <View key={s.location_id} style={styles.locationRow}>
                <Text style={styles.locationName}>{s.location_name}</Text>
                <Text style={styles.locationQty}>{s.quantity.toFixed(2)}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Pricing</Text>
        <View style={styles.priceRow}>
          <View>
            <Text style={styles.priceLabel}>Cost Price</Text>
            <Text style={styles.priceValue}>{formatCurrency(product.cost_price)}</Text>
          </View>
          <View>
            <Text style={styles.priceLabel}>Sale Price</Text>
            <Text style={styles.priceValue}>{formatCurrency(product.sale_price)}</Text>
          </View>
          <View>
            <Text style={styles.priceLabel}>Total Value</Text>
            <Text style={[styles.priceValue, { color: colors.primary }]}>
              {formatCurrency(product.total_value)}
            </Text>
          </View>
        </View>
      </Card>

      {product.distributor ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Distributor</Text>
          <Text style={styles.detailValue}>{product.distributor}</Text>
        </Card>
      ) : null}

      {product.type === 'Wine' && product.vintage_year ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Vintage Year</Text>
          <Text style={styles.detailValue}>{product.vintage_year}</Text>
        </Card>
      ) : null}

      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Barcodes</Text>
          {isAdmin && (
            <TouchableOpacity onPress={() => setShowBarcodeInput(!showBarcodeInput)}>
              <Ionicons
                name={showBarcodeInput ? 'close-circle' : 'add-circle'}
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>
          )}
        </View>

        {showBarcodeInput && (
          <View style={styles.barcodeInput}>
            <Input
              value={newBarcode}
              onChangeText={setNewBarcode}
              placeholder="Enter barcode value"
              containerStyle={{ flex: 1, marginBottom: 0, marginRight: spacing.sm }}
            />
            <Button title="Add" onPress={handleAddBarcode} size="sm" />
          </View>
        )}

        {product.barcodes && product.barcodes.length > 0 ? (
          product.barcodes.map((b) => (
            <View key={b.id} style={styles.barcodeRow}>
              <Ionicons name="barcode-outline" size={20} color={colors.textSecondary} />
              <Text style={styles.barcodeValue}>{b.barcode_value}</Text>
              {isAdmin && (
                <TouchableOpacity onPress={() => handleRemoveBarcode(b.id)}>
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                </TouchableOpacity>
              )}
            </View>
          ))
        ) : (
          <Text style={styles.noBarcodes}>No barcodes attached</Text>
        )}
      </Card>

      <View style={styles.actions}>
        <Button
          title="Change Stock"
          onPress={() =>
            navigation.navigate('CheckInOut', {
              screen: 'CheckInOutHome',
              params: { preselectedProductId: productId },
            })
          }
          size="lg"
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
  loadingText: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
  },
  headerCard: {
    margin: spacing.md,
  },
  productName: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  badge: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  badgeText: {
    color: colors.white,
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  badgeSecondary: {
    backgroundColor: colors.background,
  },
  badgeTextSecondary: {
    color: colors.textSecondary,
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  section: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  stockValue: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.text,
  },
  stockSubtext: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  locationBreakdown: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  locationName: {
    fontSize: fontSize.sm,
    color: colors.text,
  },
  locationQty: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.primary,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  priceLabel: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  priceValue: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  detailValue: {
    fontSize: fontSize.md,
    color: colors.text,
  },
  barcodeInput: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  barcodeValue: {
    flex: 1,
    fontSize: fontSize.sm,
    color: colors.text,
    fontFamily: 'monospace',
  },
  noBarcodes: {
    fontSize: fontSize.sm,
    color: colors.textLight,
    fontStyle: 'italic',
  },
  actions: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
});
