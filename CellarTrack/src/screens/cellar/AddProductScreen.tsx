import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { createProduct, addBarcode } from '../../services/productService';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Card from '../../components/Card';
import { ProductType } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

const TYPE_OPTIONS: { type: ProductType; icon: string; color: string }[] = [
  { type: 'Wine', icon: 'wine-outline', color: colors.wine },
  { type: 'Liquor', icon: 'flask-outline', color: colors.liquor },
  { type: 'Beer', icon: 'beer-outline', color: colors.beer },
  { type: 'Other', icon: 'cube-outline', color: colors.other },
];

export default function AddProductScreen({ navigation }: any) {
  const { business } = useAuth();
  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState<ProductType | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [size, setSize] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [distributor, setDistributor] = useState('');
  const [vintageYear, setVintageYear] = useState('');
  const [barcode, setBarcode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSelectType = (type: ProductType) => {
    setSelectedType(type);
    setStep(2);
  };

  const handleSubmitDetails = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Product name is required');
      return;
    }
    if (!costPrice.trim() || isNaN(Number(costPrice))) {
      Alert.alert('Error', 'Valid cost price is required');
      return;
    }
    if (!salePrice.trim() || isNaN(Number(salePrice))) {
      Alert.alert('Error', 'Valid sale price is required');
      return;
    }
    setStep(3);
  };

  const handleCreate = async () => {
    if (!business || !selectedType) return;
    setLoading(true);
    try {
      const product = await createProduct({
        business_id: business.id,
        name: name.trim(),
        type: selectedType,
        category: category.trim(),
        size: size.trim(),
        cost_price: Number(costPrice),
        sale_price: Number(salePrice),
        distributor: distributor.trim() || undefined,
        vintage_year: selectedType === 'Wine' && vintageYear ? Number(vintageYear) : undefined,
      });

      if (barcode.trim()) {
        await addBarcode(product.id, barcode.trim());
      }

      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not create product');
    }
    setLoading(false);
  };

  if (step === 1) {
    return (
      <View style={styles.container}>
        <Text style={styles.stepTitle}>What type of product?</Text>
        <View style={styles.typeGrid}>
          {TYPE_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.type}
              style={styles.typeTile}
              onPress={() => handleSelectType(opt.type)}
              activeOpacity={0.7}
            >
              <Ionicons name={opt.icon as any} size={48} color={opt.color} />
              <Text style={styles.tileText}>{opt.type}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  if (step === 2) {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Text style={styles.stepTitle}>Product Details</Text>

          <Input label="Name *" value={name} onChangeText={setName} placeholder="e.g. Grey Goose" />
          <Input
            label="Type"
            value={selectedType || ''}
            editable={false}
          />
          <Input
            label="Category"
            value={category}
            onChangeText={setCategory}
            placeholder="e.g. Vodka, IPA, Rosé"
          />
          <Input label="Size" value={size} onChangeText={setSize} placeholder="e.g. 750ml, 1L" />
          <Input
            label="Cost Price *"
            value={costPrice}
            onChangeText={setCostPrice}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
          <Input
            label="Sale Price *"
            value={salePrice}
            onChangeText={setSalePrice}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
          <Input
            label="Distributor / Supplier"
            value={distributor}
            onChangeText={setDistributor}
            placeholder="Optional"
          />
          {selectedType === 'Wine' && (
            <Input
              label="Vintage Year"
              value={vintageYear}
              onChangeText={setVintageYear}
              placeholder="e.g. 2019"
              keyboardType="number-pad"
            />
          )}

          <View style={styles.buttonRow}>
            <Button title="Back" onPress={() => setStep(1)} variant="outline" />
            <Button title="Next" onPress={handleSubmitDetails} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // Step 3: Barcode
  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.stepTitle}>Add a Barcode (Optional)</Text>
        <Text style={styles.stepSubtitle}>
          You can scan or enter a barcode now, or add one later.
        </Text>

        <Input
          label="Barcode"
          value={barcode}
          onChangeText={setBarcode}
          placeholder="Enter barcode number"
        />

        <View style={styles.buttonRow}>
          <Button title="Back" onPress={() => setStep(2)} variant="outline" />
          <Button
            title={barcode.trim() ? 'Create Product' : 'Skip & Create'}
            onPress={handleCreate}
            loading={loading}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  stepTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  stepSubtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  typeTile: {
    width: '43%',
    aspectRatio: 1,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  tileText: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.sm,
  },
  form: {
    padding: spacing.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
});
