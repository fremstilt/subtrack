import { View, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Text } from '../../components/ui/Text';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/colors';
import { useSubscriptionsStore } from '../../store/subscriptions';
import {
  formatCurrency,
  toMonthlyAmount,
  billingCycleLabel,
  formatShortDate,
  daysUntil,
  daysUntilLabel,
  getPastBillingDates,
} from '../../lib/utils';
import type { BillingCycle } from '../../types/database';

export default function SubscriptionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { subscriptions, remove, toggleActive } = useSubscriptionsStore();
  const sub = subscriptions.find((s) => s.id === id);

  if (!sub) {
    return (
      <Screen>
        <Text variant="body" color="secondary">Subscription not found.</Text>
        <Button label="Go back" onPress={() => router.back()} variant="ghost" style={{ marginTop: 16 }} />
      </Screen>
    );
  }

  const brandColor = sub.brand_color ?? Colors.accentPrimary;
  const monthly = toMonthlyAmount(sub.amount, sub.billing_cycle as BillingCycle);
  const days = daysUntil(sub.next_billing_date);

  // Compute past billing history (last 5 payments)
  const pastDates = getPastBillingDates(sub.next_billing_date, sub.billing_cycle as BillingCycle, 5);

  // Total paid this year
  const thisYear = new Date().getFullYear();
  const paidThisYear = pastDates.filter((d) => new Date(d).getFullYear() === thisYear).length;
  const totalThisYear = paidThisYear * sub.amount;

  function handleDelete() {
    Alert.alert(
      'Remove subscription',
      `Delete ${sub!.name}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await remove(sub!.id);
            router.back();
          },
        },
      ]
    );
  }

  function handleToggle() {
    toggleActive(sub!.id);
  }

  return (
    <Screen safe padded={false}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <View style={[styles.header, { backgroundColor: brandColor + '1A' }]}>
          {/* Back button */}
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} hitSlop={12}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>

          {/* Logo */}
          <View style={[styles.logoWrapper, { backgroundColor: brandColor + '30' }]}>
            <Text style={[styles.logoLetter, { color: brandColor }]}>
              {sub.name.charAt(0).toUpperCase()}
            </Text>
          </View>

          {/* Name + status */}
          <Text variant="heading" style={styles.subName}>{sub.name}</Text>
          {sub.category && (
            <Text variant="caption" color="secondary" style={styles.subCategory}>
              {sub.category}
            </Text>
          )}
          {!sub.is_active && (
            <View style={styles.pausedBadge}>
              <Text style={styles.pausedText}>Paused</Text>
            </View>
          )}
        </View>

        <View style={styles.body}>

          {/* ── Stats row ────────────────────────────────────────────────────── */}
          <View style={styles.statsRow}>
            <StatCard
              label={billingCycleLabel(sub.billing_cycle as BillingCycle)}
              value={formatCurrency(sub.amount, sub.currency)}
            />
            <StatCard
              label="Per month"
              value={formatCurrency(monthly, sub.currency)}
            />
            <StatCard
              label="Next billing"
              value={formatShortDate(sub.next_billing_date)}
              sub={days >= 0 ? daysUntilLabel(sub.next_billing_date) : undefined}
              highlight={days >= 0 && days <= 3}
            />
          </View>

          {/* ── Annual stat ───────────────────────────────────────────────────── */}
          {totalThisYear > 0 && (
            <View style={styles.annualCard}>
              <Text variant="caption" color="secondary">Paid this year</Text>
              <Text variant="subheading">{formatCurrency(totalThisYear, sub.currency)}</Text>
              <Text variant="caption" color="secondary">({paidThisYear} payment{paidThisYear !== 1 ? 's' : ''})</Text>
            </View>
          )}

          {/* ── Billing history ───────────────────────────────────────────────── */}
          <View style={styles.section}>
            <Text variant="caption" color="secondary" style={styles.sectionLabel}>
              BILLING HISTORY
            </Text>
            <View style={styles.historyList}>
              {/* Upcoming next payment */}
              <HistoryRow
                date={sub.next_billing_date}
                amount={sub.amount}
                currency={sub.currency}
                label="Next"
                accent={brandColor}
              />
              {/* Past payments */}
              {pastDates.map((date, i) => (
                <HistoryRow
                  key={date}
                  date={date}
                  amount={sub.amount}
                  currency={sub.currency}
                  isLast={i === pastDates.length - 1}
                />
              ))}
            </View>
          </View>

          {/* ── Notes ─────────────────────────────────────────────────────────── */}
          {sub.notes ? (
            <View style={styles.section}>
              <Text variant="caption" color="secondary" style={styles.sectionLabel}>NOTES</Text>
              <View style={styles.notesCard}>
                <Text variant="body" color="secondary">{sub.notes}</Text>
              </View>
            </View>
          ) : null}

          {/* ── Actions ───────────────────────────────────────────────────────── */}
          <View style={styles.actions}>
            <Button
              label="Edit"
              variant="secondary"
              onPress={() => router.push(`/subscription/add?editId=${sub.id}`)}
              style={styles.actionButton}
            />
            <Button
              label={sub.is_active ? 'Pause' : 'Resume'}
              variant="ghost"
              onPress={handleToggle}
              style={styles.actionButton}
            />
          </View>

          {/* ── Danger zone ───────────────────────────────────────────────────── */}
          <View style={styles.dangerZone}>
            <TouchableOpacity onPress={handleDelete} style={styles.deleteButton} activeOpacity={0.8}>
              <Text style={styles.deleteText}>Delete Subscription</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <View style={statStyles.card}>
      <Text variant="caption" color="secondary" style={statStyles.label}>{label}</Text>
      <Text
        variant="subheading"
        style={[statStyles.value, highlight && statStyles.highlight]}
      >
        {value}
      </Text>
      {sub && (
        <Text variant="caption" color="secondary" style={statStyles.sub}>{sub}</Text>
      )}
    </View>
  );
}

function HistoryRow({
  date,
  amount,
  currency,
  label,
  accent,
  isLast,
}: {
  date: string;
  amount: number;
  currency: string;
  label?: string;
  accent?: string;
  isLast?: boolean;
}) {
  return (
    <View style={[historyStyles.row, !isLast && historyStyles.divider]}>
      <View style={[historyStyles.dot, accent ? { backgroundColor: accent } : undefined]} />
      <View style={historyStyles.info}>
        <Text variant="caption" style={accent ? { color: accent } : undefined}>
          {label ?? formatShortDate(date)}
        </Text>
        {label && (
          <Text variant="caption" color="secondary">{formatShortDate(date)}</Text>
        )}
      </View>
      <Text variant="caption" style={accent ? { color: accent, fontWeight: '600' } : undefined}>
        {formatCurrency(amount, currency)}
      </Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  header: {
    paddingTop: 8,
    paddingBottom: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  backIcon: {
    fontSize: 28,
    color: Colors.textPrimary,
    lineHeight: 32,
  },
  logoWrapper: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoLetter: {
    fontSize: 32,
    fontWeight: '700',
  },
  subName: {
    textAlign: 'center',
  },
  subCategory: {
    marginTop: -4,
  },
  pausedBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pausedText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  annualCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    letterSpacing: 0.8,
    fontSize: 11,
  },
  historyList: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
  },
  notesCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
  },
  dangerZone: {
    marginTop: 8,
    alignItems: 'center',
  },
  deleteButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  deleteText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '500',
  },
});

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  label: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 14,
  },
  sub: {
    fontSize: 10,
  },
  highlight: {
    color: Colors.danger,
  },
});

const historyStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.textSecondary,
  },
  info: {
    flex: 1,
    gap: 1,
  },
});
