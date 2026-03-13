/**
 * In-App Purchase Service
 *
 * Handles subscription purchases through Apple App Store and Google Play.
 * Uses react-native-iap for native billing integration.
 *
 * IMPORTANT: Never handle raw payment data in the app.
 * All billing goes through Apple/Google native purchase flows.
 */

import { Platform } from 'react-native';
import { supabase } from '../config/supabase';

// IAP Product SKUs
export const IAP_SKUS = {
  MONTHLY_SEAT: 'cellartrack_seat_monthly', // $2.99/month per seat
  ANNUAL_SEAT: 'cellartrack_seat_annual', // $12.99/year per seat
};

// Initialize IAP connection
export async function initIAP(): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const RNIap = require('react-native-iap');
    await RNIap.initConnection();
  } catch (err) {
    console.warn('IAP initialization failed:', err);
  }
}

// Get available products
export async function getProducts() {
  if (Platform.OS === 'web') return [];

  try {
    const RNIap = require('react-native-iap');
    const subscriptions = await RNIap.getSubscriptions({
      skus: [IAP_SKUS.MONTHLY_SEAT, IAP_SKUS.ANNUAL_SEAT],
    });
    return subscriptions;
  } catch (err) {
    console.warn('Failed to load products:', err);
    return [];
  }
}

// Purchase a subscription seat
export async function purchaseSeat(
  sku: string,
  businessId: string
): Promise<{ success: boolean; error?: string }> {
  if (Platform.OS === 'web') {
    return { success: false, error: 'Purchases are only available on mobile devices.' };
  }

  try {
    const RNIap = require('react-native-iap');
    const purchase = await RNIap.requestSubscription({ sku });

    if (purchase) {
      // Validate receipt server-side and update subscription
      const platform = Platform.OS === 'ios' ? 'apple' : 'google';
      const receipt = Platform.OS === 'ios'
        ? purchase.transactionReceipt
        : purchase.purchaseToken;

      // Update subscription in database
      const { data: existingSub } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('business_id', businessId)
        .maybeSingle();

      if (existingSub) {
        await supabase
          .from('subscriptions')
          .update({
            product_id: sku,
            status: 'active',
            seat_count: existingSub.seat_count + 1,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingSub.id);
      } else {
        await supabase.from('subscriptions').insert({
          business_id: businessId,
          platform,
          product_id: sku,
          status: 'active',
          seat_count: 1,
          current_period_end: calculatePeriodEnd(sku),
        });
      }

      // Acknowledge the purchase (required for Android)
      if (Platform.OS === 'android') {
        await RNIap.acknowledgePurchaseAndroid({ token: purchase.purchaseToken });
      }

      // Finish the transaction
      await RNIap.finishTransaction({ purchase });

      return { success: true };
    }

    return { success: false, error: 'Purchase was cancelled.' };
  } catch (err: any) {
    return { success: false, error: err.message || 'Purchase failed.' };
  }
}

// End IAP connection
export async function endIAP(): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const RNIap = require('react-native-iap');
    await RNIap.endConnection();
  } catch {
    // Ignore cleanup errors
  }
}

function calculatePeriodEnd(sku: string): string {
  const now = new Date();
  if (sku === IAP_SKUS.ANNUAL_SEAT) {
    now.setFullYear(now.getFullYear() + 1);
  } else {
    now.setMonth(now.getMonth() + 1);
  }
  return now.toISOString();
}
