import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchUsers, inviteUser, removeUser, transferOwnership } from '../../services/userService';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { User } from '../../types';
import { colors, spacing, fontSize, borderRadius, shadows } from '../../config/theme';

export default function ManageUsersScreen() {
  const { business, user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [email, setEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [showInvite, setShowInvite] = useState(false);

  const loadUsers = async () => {
    if (!business) return;
    const data = await fetchUsers(business.id);
    setUsers(data);
  };

  useEffect(() => {
    loadUsers();
  }, [business]);

  const handleInvite = async () => {
    if (!business || !currentUser || !email.trim()) return;
    setInviting(true);
    try {
      await inviteUser(business.id, email.trim(), currentUser.id);
      Alert.alert('Invited', `Invitation sent to ${email.trim()}`);
      setEmail('');
      setShowInvite(false);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
    setInviting(false);
  };

  const handleRemove = (u: User) => {
    Alert.alert('Remove User', `Remove ${u.name || u.email} from your team?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeUser(u.id);
            loadUsers();
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  };

  const handleTransfer = (u: User) => {
    if (!currentUser) return;
    Alert.alert(
      'Transfer Ownership',
      `Make ${u.name || u.email} the Admin? You will become a staff member.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Transfer',
          style: 'destructive',
          onPress: async () => {
            try {
              await transferOwnership(currentUser.id, u.id);
              Alert.alert('Done', 'Ownership transferred. Please sign in again.');
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  const renderUser = ({ item }: { item: User }) => (
    <Card style={styles.userCard}>
      <View style={styles.userRow}>
        <View style={styles.userAvatar}>
          <Text style={styles.avatarText}>
            {(item.name || item.email)[0].toUpperCase()}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{item.name || 'Unnamed'}</Text>
          <Text style={styles.userEmail}>{item.email}</Text>
          <View style={styles.badges}>
            <View
              style={[
                styles.badge,
                item.role === 'admin' ? styles.badgeAdmin : styles.badgeStaff,
              ]}
            >
              <Text style={styles.badgeText}>
                {item.role === 'admin' ? 'Admin' : 'Staff'}
              </Text>
            </View>
            {item.status !== 'active' && (
              <View style={styles.badgeWarning}>
                <Text style={styles.badgeText}>{item.status}</Text>
              </View>
            )}
          </View>
        </View>
        {item.role !== 'admin' && item.id !== currentUser?.id && (
          <View style={styles.userActions}>
            <TouchableOpacity onPress={() => handleTransfer(item)} style={styles.actionBtn}>
              <Ionicons name="swap-horizontal" size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleRemove(item)} style={styles.actionBtn}>
              <Ionicons name="trash-outline" size={18} color={colors.error} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Team Members</Text>
        <Button
          title="Invite"
          onPress={() => setShowInvite(!showInvite)}
          size="sm"
        />
      </View>

      {showInvite && (
        <Card style={styles.inviteCard}>
          <Input
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="staff@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Button
            title="Send Invitation"
            onPress={handleInvite}
            loading={inviting}
          />
        </Card>
      )}

      <FlatList
        data={users}
        renderItem={renderUser}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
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
  inviteCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  userCard: {
    marginBottom: spacing.sm,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.white,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  userEmail: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  badges: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  badgeAdmin: {
    backgroundColor: colors.primary,
  },
  badgeStaff: {
    backgroundColor: colors.textSecondary,
  },
  badgeWarning: {
    backgroundColor: colors.warning,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
  },
  userActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtn: {
    padding: spacing.sm,
  },
});
