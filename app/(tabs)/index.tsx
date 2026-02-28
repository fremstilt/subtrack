import { useCallback } from 'react';
import { View, ScrollView, FlatList, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Text } from '../../components/ui/Text';
import { Card } from '../../components/ui/Card';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { UpcomingPaymentCard } from '../../components/subscription/UpcomingPaymentCard';
import { SubscriptionCard } from '../../components/subscription/SubscriptionCard';
import { Colors } from '../../constants/colors';
import { useAuthStore } from '../../store/auth';
import { useSubscriptionsStore } from '../../store/subscriptions';
import { formatCurrency, totalMonthlySpend, daysUntil } from '../../lib/utils';

// Stable formatter defined outside component to avoid re-creating it on each render
function currencyFormatter(v: number) {
  return formatCurrency(v);
}

export default function DashboardScreen() {
  const router = useRouter();
  const { session } = useAuthStore();
  const { subscriptions, remove, toggleActive, isLoading } = useSubscriptionsStore();

  const active = subscriptions.filter((s) => s.is_active);
  const monthly = totalMonthlySpend(subscriptions);
  const greeting = getGreeting();
  const firstName = session?.user?.email?.split('@')[0] ?? 'there';

  const handleRemove = useCallback((id: string) => remove(id), [remove]);
  const handleToggle = useCallback((id: string) => toggleActive(id), [toggleActive]);

  // Next 30 days upcoming (for horizontal scroll)
  const upcoming = subscriptions
    .filter((s) => s.is_active && daysUntil(s.next_billing_date) >= 0 && daysUntil(s.next_billing_date) <= 30)
    .sort((a, b) => daysUntil(a.next_billing_date) - daysUntil(b.next_billing_date))
    .slice(0, 10);

  // Next 7 days (for list)
  const next7 = subscriptions
    .filter((s) => s.is_active && daysUntil(s.next_billing_date) >= 0 && daysUntil(s.next_billing_date) <= 7)
    .sort((a, b) => daysUntil(a.next_billing_date) - daysUntil(b.next_billing_date));

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text variant="caption" color="secondary">{greeting}</Text>
            <Text variant="subheading">{firstName}</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {firstName.charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Skeleton while loading */}
        {isLoading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* Hero */}
            <Card style={styles.hero}>
              <Text variant="caption" color="secondary">Monthly spend</Text>
              <AnimatedNumber
                value={monthly}
                formatter={currencyFormatter}
                style={styles.heroAmount}
              />
              <Text variant="caption" color="secondary">
                {active.length} active subscription{active.length !== 1 ? 's' : ''}
              </Text>
            </Card>

            {/* Upcoming — horizontal scroll */}
            {upcoming.length > 0 && (
              <View style={styles.section}>
                <Text variant="subheading" style={styles.sectionTitle}>Upcoming</Text>
                <FlatList
                  data={upcoming}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => <UpcomingPaymentCard subscription={item} />}
                  contentContainerStyle={styles.horizontalList}
                />
              </View>
            )}

            {/* Next 7 days — vertical list */}
            {next7.length > 0 && (
              <View style={styles.section}>
                <Text variant="subheading" style={styles.sectionTitle}>Next 7 days</Text>
                <View style={styles.cardGroup}>
                  {next7.map((sub, i) => (
                    <View key={sub.id}>
                      <SubscriptionCard
                        subscription={sub}
                        onDelete={() => handleRemove(sub.id)}
                        onToggleActive={() => handleToggle(sub.id)}
                      />
                      {i < next7.length - 1 && <View style={styles.divider} />}
                    </View>
                  ))}
                </View>
              </View>
            )}

            {subscriptions.length === 0 && (
              <Card style={styles.emptyCard}>
                <Text variant="body" color="secondary" style={styles.emptyText}>
                  No subscriptions yet.{'\n'}Tap + to add your first one.
                </Text>
              </Card>
            )}
          </>
        )}
      </ScrollView>

      {/* FAB */}
      <View style={styles.fabWrapper}>
        <Card onPress={() => router.push('/subscription/add')} elevated style={styles.fab}>
          <Text style={styles.fabIcon}>+</Text>
        </Card>
      </View>
    </Screen>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const styles = StyleSheet.create({
  scroll: { paddingVertical: 16, paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.accentPrimary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  hero: {
    marginBottom: 28,
    paddingVertical: 24,
    paddingHorizontal: 20,
    gap: 6,
  },
  heroAmount: {
    fontSize: 40,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  section: { marginBottom: 24 },
  sectionTitle: { marginBottom: 12 },
  horizontalList: { paddingBottom: 4 },
  cardGroup: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: 72 },
  emptyCard: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { textAlign: 'center', lineHeight: 22 },
  fabWrapper: { position: 'absolute', bottom: 24, right: 20 },
  fab: {
    width: 56, height: 56, borderRadius: 28, padding: 0,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.accentPrimary,
    shadowOpacity: 0.45, shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  fabIcon: { fontSize: 28, color: Colors.accentPrimary, fontWeight: '300' },
});
