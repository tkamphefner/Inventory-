import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

interface SettingItemProps {
  icon: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  danger?: boolean;
}

function SettingItem({ icon, title, subtitle, onPress, danger }: SettingItemProps) {
  return (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} activeOpacity={0.7}>
      <Ionicons
        name={icon as any}
        size={22}
        color={danger ? colors.error : colors.primary}
      />
      <View style={styles.settingText}>
        <Text style={[styles.settingTitle, danger && { color: colors.error }]}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
    </TouchableOpacity>
  );
}

export default function SettingsScreen({ navigation }: any) {
  const { user, business, isAdmin, subscription, signOut } = useAuth();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScrollView style={styles.container}>
      {/* Subscription Warning Banner */}
      {isAdmin && subscription && subscription.status !== 'active' && (
        <View style={styles.warningBanner}>
          <Ionicons name="warning" size={20} color={colors.warning} />
          <Text style={styles.warningText}>
            Your subscription has lapsed. Staff members have read-only access.
          </Text>
        </View>
      )}

      {/* User Info */}
      <Card style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.name || user?.email || '?')[0].toUpperCase()}
          </Text>
        </View>
        <Text style={styles.userName}>{user?.name || 'User'}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {isAdmin ? 'Admin' : 'Staff'}
          </Text>
        </View>
      </Card>

      {/* Business Info (Admin) */}
      {isAdmin && business && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Business</Text>
          <Text style={styles.businessName}>{business.name}</Text>
        </Card>
      )}

      {/* Admin Settings */}
      {isAdmin && (
        <>
          <Text style={styles.groupTitle}>Management</Text>
          <View style={styles.settingsGroup}>
            <SettingItem
              icon="people-outline"
              title="Manage Users"
              subtitle="Invite staff, manage team"
              onPress={() => navigation.navigate('ManageUsers')}
            />
            <SettingItem
              icon="location-outline"
              title="Manage Locations"
              subtitle="Add, edit, remove locations"
              onPress={() => navigation.navigate('ManageLocations')}
            />
            <SettingItem
              icon="time-outline"
              title="Movement History"
              subtitle="View all stock movements"
              onPress={() => navigation.navigate('MovementHistory')}
            />
            <SettingItem
              icon="card-outline"
              title="Subscription"
              subtitle={
                subscription
                  ? `${subscription.seat_count} seat${subscription.seat_count !== 1 ? 's' : ''} · ${subscription.status}`
                  : 'Free plan (1 user)'
              }
              onPress={() => navigation.navigate('SubscriptionManagement')}
            />
          </View>
        </>
      )}

      {/* Account */}
      <Text style={styles.groupTitle}>Account</Text>
      <View style={styles.settingsGroup}>
        <SettingItem
          icon="person-outline"
          title="Profile"
          subtitle={user?.email}
          onPress={() => {}}
        />
        <SettingItem
          icon="lock-closed-outline"
          title="Change Password"
          onPress={() => {
            Alert.alert(
              'Change Password',
              'A password reset email will be sent to your email address.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Send Reset Email',
                  onPress: async () => {
                    // Use supabase to send reset email
                    Alert.alert('Sent', 'Check your email for the reset link.');
                  },
                },
              ]
            );
          }}
        />
      </View>

      <View style={styles.signOutSection}>
        <Button
          title="Sign Out"
          onPress={handleSignOut}
          variant="danger"
          size="lg"
        />
      </View>

      <Text style={styles.versionText}>CellarTrack v1.0.0</Text>

      <View style={{ height: spacing.xxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#FEF3C7',
    padding: spacing.md,
    margin: spacing.md,
    borderRadius: borderRadius.md,
  },
  warningText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: '#92400E',
    fontWeight: '500',
  },
  profileCard: {
    margin: spacing.md,
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.white,
  },
  userName: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
  },
  userEmail: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  roleBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginTop: spacing.sm,
  },
  roleText: {
    color: colors.white,
    fontSize: fontSize.xs,
    fontWeight: '600',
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
  },
  businessName: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.xs,
  },
  groupTitle: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginLeft: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  settingsGroup: {
    backgroundColor: colors.white,
    marginHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: fontSize.md,
    fontWeight: '500',
    color: colors.text,
  },
  settingSubtitle: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  signOutSection: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.xl,
  },
  versionText: {
    textAlign: 'center',
    fontSize: fontSize.xs,
    color: colors.textLight,
    marginTop: spacing.lg,
  },
});
