import { useCallback } from 'react';
import { View, SectionList, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Text } from '../../components/ui/Text';
import { Button } from '../../components/ui/Button';
import { SubscriptionListSkeleton } from '../../components/ui/Skeleton';
import { SubscriptionCard } from '../../components/subscription/SubscriptionCard';
import { Colors } from '../../constants/colors';
import { useSubscriptionsStore } from '../../store/subscriptions';
import type { Subscription } from '../../types/database';

interface Section {
  title: string;
  data: Subscription[];
}

export default function SubscriptionsScreen() {
  const router = useRouter();
  const { subscriptions, remove, toggleActive, isLoading } = useSubscriptionsStore();
  const handleRemove = useCallback((id: string) => remove(id), [remove]);
  const handleToggle = useCallback((id: string) => toggleActive(id), [toggleActive]);

  // Group by category
  const sections: Section[] = Object.entries(
    subscriptions.reduce<Record<string, Subscription[]>>((acc, sub) => {
      const cat = sub.category ?? 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(sub);
      return acc;
    }, {}),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, data]) => ({ title, data }));

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <Text variant="heading">Subscriptions</Text>
        <Text variant="caption" color="secondary">
          {subscriptions.length} total
        </Text>
      </View>

      {isLoading ? (
        <SubscriptionListSkeleton />
      ) : subscriptions.length === 0 ? (
        <View style={styles.empty}>
          <Text variant="subheading" style={styles.emptyTitle}>No subscriptions yet</Text>
          <Text variant="body" color="secondary" style={styles.emptySubtitle}>
            Add the services you pay for and we'll track them for you.
          </Text>
          <Button
            label="Add your first"
            onPress={() => router.push('/subscription/add')}
            style={styles.emptyButton}
          />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text variant="caption" color="secondary" style={styles.sectionHeader}>
              {section.title.toUpperCase()}
            </Text>
          )}
          renderItem={({ item, index, section }) => {
            const isFirst = index === 0;
            const isLast = index === section.data.length - 1;
            return (
              <View style={[
                styles.cardWrapper,
                isFirst && styles.cardFirst,
                isLast && styles.cardLast,
              ]}>
                <SubscriptionCard
                  subscription={item}
                  onDelete={() => handleRemove(item.id)}
                  onToggleActive={() => handleToggle(item.id)}
                />
                {!isLast && <View style={styles.divider} />}
              </View>
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sectionHeader: {
    marginBottom: 8,
    marginTop: 20,
    letterSpacing: 0.8,
  },
  cardWrapper: {
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  cardFirst: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  cardLast: {
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: 72,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    textAlign: 'center',
  },
  emptySubtitle: {
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyButton: {
    marginTop: 8,
    minWidth: 160,
  },
});
