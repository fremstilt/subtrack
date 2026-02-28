import React, { memo } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from '../ui/Text';
import { Colors } from '../../constants/colors';
import { formatCurrency, daysUntilLabel } from '../../lib/utils';
import { hexWithAlpha } from '../../lib/utils';
import type { Subscription } from '../../types/database';

interface Props {
  subscription: Subscription;
}

export const UpcomingPaymentCard = memo(function UpcomingPaymentCard({ subscription }: Props) {
  const router = useRouter();
  const brandColor = subscription.brand_color ?? Colors.accentPrimary;

  return (
    <TouchableOpacity
      onPress={() => router.push(`/subscription/${subscription.id}`)}
      style={[styles.card, { borderTopColor: brandColor }]}
      activeOpacity={0.85}
    >
      {/* Logo */}
      <Text style={[styles.logo, { color: brandColor }]}>
        {subscription.name.charAt(0).toUpperCase()}
      </Text>

      {/* Name */}
      <Text variant="caption" style={styles.name} numberOfLines={1}>
        {subscription.name}
      </Text>

      {/* Days */}
      <Text variant="caption" color="secondary" style={styles.days}>
        {daysUntilLabel(subscription.next_billing_date)}
      </Text>

      {/* Amount */}
      <Text variant="subheading" style={styles.amount}>
        {formatCurrency(subscription.amount, subscription.currency)}
      </Text>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    width: 120,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    marginRight: 10,
    gap: 4,
    borderTopWidth: 3,
  },
  logo: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  name: {
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  days: {
    fontSize: 11,
  },
  amount: {
    marginTop: 4,
    fontSize: 15,
  },
});
