import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

// IAP Product IDs
const IAP_PRODUCTS = {
  monthly: 'cellartrack_seat_monthly',
  annual: 'cellartrack_seat_annual',
};

export default function SubscriptionScreen() {
  const { subscription, user, business } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('monthly');

  const handleManageSubscription = () => {
    // In production, this would open the native subscription management
    // through Apple/Google's native flows
    Alert.alert(
      'Manage Subscription',
      Platform.OS === 'ios'
        ? 'You will be redirected to your Apple subscription settings.'
        : Platform.OS === 'android'
        ? 'You will be redirected to Google Play subscription settings.'
        : 'Subscription management is available on mobile devices.',
    );
  };

  const handleCancelSubscription = () => {
    Alert.alert(
      'Cancel Subscription',
      'Are you sure? All staff members will immediately lose write access.',
      [
        { text: 'Keep Subscription', style: 'cancel' },
        {
          text: 'Cancel Subscription',
          style: 'destructive',
          onPress: () => {
            // In production, route through Apple/Google native cancellation
            Alert.alert(
              'Redirect',
              'You will be redirected to manage your subscription through the app store.'
            );
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Subscription</Text>

      {/* Current Plan */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Current Plan</Text>
        {subscription ? (
          <>
            <View style={styles.planRow}>
              <Text style={styles.planLabel}>Plan</Text>
              <Text style={styles.planValue}>
                {subscription.product_id.includes('annual') ? 'Annual' : 'Monthly'}
              </Text>
            </View>
            <View style={styles.planRow}>
              <Text style={styles.planLabel}>Paid Seats</Text>
              <Text style={styles.planValue}>{subscription.seat_count}</Text>
            </View>
            <View style={styles.planRow}>
              <Text style={styles.planLabel}>Status</Text>
              <Text
                style={[
                  styles.planValue,
                  subscription.status === 'active'
                    ? { color: colors.success }
                    : { color: colors.error },
                ]}
              >
                {subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1)}
              </Text>
            </View>
            <View style={styles.planRow}>
              <Text style={styles.planLabel}>Next Billing</Text>
              <Text style={styles.planValue}>
                {new Date(subscription.current_period_end).toLocaleDateString()}
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.freePlan}>
            <Ionicons name="checkmark-circle" size={32} color={colors.success} />
            <Text style={styles.freeText}>Free Plan</Text>
            <Text style={styles.freeSubtext}>1 user (Admin) — no payment required</Text>
          </View>
        )}
      </Card>

      {/* Pricing */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Staff Seats</Text>
        <Text style={styles.pricingInfo}>
          Your admin seat is always free. Each additional staff user requires a paid seat.
        </Text>

        <View style={styles.planOptions}>
          <TouchableOpacity
            style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardActive]}
            onPress={() => setSelectedPlan('monthly')}
          >
            <Text style={[styles.planPrice, selectedPlan === 'monthly' && styles.planPriceActive]}>
              $2.99
            </Text>
            <Text style={[styles.planPeriod, selectedPlan === 'monthly' && styles.planPeriodActive]}>
              /month per seat
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.planCard, selectedPlan === 'annual' && styles.planCardActive]}
            onPress={() => setSelectedPlan('annual')}
          >
            <View style={styles.saveBadge}>
              <Text style={styles.saveText}>Save 64%</Text>
            </View>
            <Text style={[styles.planPrice, selectedPlan === 'annual' && styles.planPriceActive]}>
              $12.99
            </Text>
            <Text style={[styles.planPeriod, selectedPlan === 'annual' && styles.planPeriodActive]}>
              /year per seat
            </Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Actions */}
      <View style={styles.actions}>
        {subscription && subscription.status === 'active' && (
          <>
            <Button
              title="Switch Plan"
              onPress={handleManageSubscription}
              variant="outline"
              size="lg"
            />
            <Button
              title="Cancel Subscription"
              onPress={handleCancelSubscription}
              variant="danger"
              size="lg"
              style={{ marginTop: spacing.sm }}
            />
          </>
        )}
      </View>

      <Text style={styles.disclaimer}>
        Payment is processed through {Platform.OS === 'ios' ? 'Apple' : Platform.OS === 'android' ? 'Google Play' : 'your app store'}.
        We never store your payment information.
      </Text>

      <View style={{ height: spacing.xxl }} />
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
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  section: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  planLabel: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  planValue: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text,
  },
  freePlan: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  freeText: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  freeSubtext: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  pricingInfo: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  planOptions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  planCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
  },
  planCardActive: {
    borderColor: colors.primary,
    backgroundColor: '#F0EFFE',
  },
  planPrice: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: colors.text,
  },
  planPriceActive: {
    color: colors.primary,
  },
  planPeriod: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  planPeriodActive: {
    color: colors.primary,
  },
  saveBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    marginBottom: spacing.sm,
  },
  saveText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
  },
  actions: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  disclaimer: {
    fontSize: fontSize.xs,
    color: colors.textLight,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.lg,
    lineHeight: 18,
  },
});
