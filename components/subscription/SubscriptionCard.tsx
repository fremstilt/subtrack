import React, { memo, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Text } from '../ui/Text';
import { Colors } from '../../constants/colors';
import { formatCurrency, toMonthlyAmount, formatShortDate, daysUntil } from '../../lib/utils';
import type { Subscription } from '../../types/database';

interface Props {
  subscription: Subscription;
  onDelete: () => void;
  onToggleActive: () => void;
}

export const SubscriptionCard = memo(function SubscriptionCard({ subscription, onDelete, onToggleActive }: Props) {
  const router = useRouter();
  const swipeRef = useRef<Swipeable>(null);
  const brandColor = subscription.brand_color ?? Colors.accentPrimary;
  const monthly = formatCurrency(
    toMonthlyAmount(subscription.amount, subscription.billing_cycle),
    subscription.currency,
  );
  const days = daysUntil(subscription.next_billing_date);

  function handleDelete() {
    swipeRef.current?.close();
    Alert.alert(
      'Remove subscription',
      `Delete ${subscription.name}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            onDelete();
          },
        },
      ],
    );
  }

  function handleToggleActive() {
    swipeRef.current?.close();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onToggleActive();
  }

  const renderRightActions = () => (
    <TouchableOpacity onPress={handleDelete} style={styles.deleteAction} activeOpacity={0.85}>
      <Text variant="caption" style={styles.actionLabel}>Delete</Text>
    </TouchableOpacity>
  );

  const renderLeftActions = () => (
    <TouchableOpacity onPress={handleToggleActive} style={styles.pauseAction} activeOpacity={0.85}>
      <Text variant="caption" style={styles.actionLabel}>
        {subscription.is_active ? 'Pause' : 'Resume'}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRightActions}
      renderLeftActions={renderLeftActions}
      overshootRight={false}
      overshootLeft={false}
    >
      <TouchableOpacity
        onPress={() => router.push(`/subscription/${subscription.id}`)}
        style={[styles.card, !subscription.is_active && styles.paused]}
        activeOpacity={0.85}
      >
        {/* Brand logo */}
        <View style={[styles.logo, { backgroundColor: brandColor + '28' }]}>
          <Text style={[styles.logoLetter, { color: brandColor }]}>
            {subscription.name.charAt(0).toUpperCase()}
          </Text>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text
            variant="subheading"
            style={!subscription.is_active ? styles.mutedText : undefined}
            numberOfLines={1}
          >
            {subscription.name}
          </Text>
          <Text variant="caption" color="secondary">
            {subscription.category ?? 'Uncategorized'} · {formatShortDate(subscription.next_billing_date)}
            {days <= 7 && days >= 0 && (
              <Text variant="caption" color="teal"> · {days === 0 ? 'Today' : `${days}d`}</Text>
            )}
          </Text>
        </View>

        {/* Right side */}
        <View style={styles.right}>
          <Text
            variant="subheading"
            style={!subscription.is_active ? styles.mutedText : undefined}
          >
            {monthly}
          </Text>
          {subscription.is_active ? (
            <Text variant="caption" color="secondary">/mo</Text>
          ) : (
            <View style={styles.pausedBadge}>
              <Text style={styles.pausedText}>Paused</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Swipeable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  paused: {
    opacity: 0.55,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    fontSize: 18,
    fontWeight: '700',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
  },
  mutedText: {
    color: Colors.textSecondary,
  },
  pausedBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  pausedText: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  deleteAction: {
    backgroundColor: Colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
  },
  pauseAction: {
    backgroundColor: Colors.accentSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
  },
  actionLabel: {
    color: '#fff',
    fontWeight: '600',
  },
});
