import { View, ScrollView, Dimensions, StyleSheet } from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { Screen } from '../../components/ui/Screen';
import { Text } from '../../components/ui/Text';
import { Card } from '../../components/ui/Card';
import { Colors } from '../../constants/colors';
import { CATEGORY_COLORS } from '../../constants/categories';
import { useSubscriptionsStore } from '../../store/subscriptions';
import { formatCurrency, totalMonthlySpend, toMonthlyAmount } from '../../lib/utils';
import type { BillingCycle } from '../../types/database';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function AnalyticsScreen() {
  const { subscriptions } = useSubscriptionsStore();
  const active = subscriptions.filter((s) => s.is_active);
  const monthly = totalMonthlySpend(subscriptions);
  const annual = monthly * 12;

  // ── Bar chart: projected monthly spend repeated over 6 months ───────────────
  const months = getPastMonthLabels(6);
  const barData = months.map((label) => ({
    value: Math.round(monthly * 100) / 100,
    label,
    frontColor: Colors.accentPrimary,
    topLabelComponent: () => null,
  }));

  // ── Pie chart: category breakdown ─────────────────────────────────────────
  const categoryTotals = active.reduce<Record<string, number>>((acc, sub) => {
    const cat = sub.category ?? 'Other';
    acc[cat] = (acc[cat] ?? 0) + toMonthlyAmount(sub.amount, sub.billing_cycle as BillingCycle);
    return acc;
  }, {});

  const pieData = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .map(([name, value]) => ({
      value: Math.round(value * 100) / 100,
      color: CATEGORY_COLORS[name] ?? Colors.textSecondary,
      text: name,
    }));

  const hasData = active.length > 0;

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Text variant="heading" style={styles.title}>Analytics</Text>

        {/* Summary stats */}
        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text variant="caption" color="secondary">Monthly</Text>
            <Text variant="subheading">{formatCurrency(monthly)}</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text variant="caption" color="secondary">Annual</Text>
            <Text variant="subheading">{formatCurrency(annual)}</Text>
          </Card>
        </View>

        {/* Bar chart */}
        <Card style={styles.chartCard}>
          <Text variant="subheading" style={styles.chartTitle}>Monthly Spend</Text>
          <Text variant="caption" color="secondary" style={styles.chartSubtitle}>
            Last 6 months (projected)
          </Text>
          {hasData ? (
            <View style={styles.chartWrapper}>
              <BarChart
                data={barData}
                width={SCREEN_WIDTH - 100}
                height={160}
                barWidth={28}
                spacing={14}
                roundedTop
                xAxisThickness={0}
                yAxisThickness={0}
                yAxisTextStyle={{ color: Colors.textSecondary, fontSize: 10 }}
                xAxisLabelTextStyle={{ color: Colors.textSecondary, fontSize: 10 }}
                noOfSections={4}
                maxValue={Math.ceil((monthly * 1.5) / 50) * 50 || 100}
                isAnimated
                animationDuration={600}
              />
            </View>
          ) : (
            <View style={styles.emptyChart}>
              <Text variant="body" color="secondary">No active subscriptions</Text>
            </View>
          )}
        </Card>

        {/* Pie chart */}
        {pieData.length > 0 && (
          <Card style={styles.chartCard}>
            <Text variant="subheading" style={styles.chartTitle}>By Category</Text>
            <View style={styles.pieRow}>
              <PieChart
                data={pieData}
                donut
                radius={80}
                innerRadius={48}
                centerLabelComponent={() => (
                  <View style={styles.pieCenter}>
                    <Text style={styles.pieCenterAmount}>{formatCurrency(monthly)}</Text>
                    <Text variant="caption" color="secondary">/mo</Text>
                  </View>
                )}
              />
              <View style={styles.legend}>
                {pieData.map((item) => (
                  <View key={item.text} style={styles.legendRow}>
                    <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                    <View style={styles.legendInfo}>
                      <Text variant="caption" numberOfLines={1}>{item.text}</Text>
                      <Text variant="caption" color="secondary">
                        {formatCurrency(item.value)}/mo
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

function getPastMonthLabels(count: number): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleString('default', { month: 'short' }));
  }
  return months;
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 40 },
  title: { paddingTop: 8, marginBottom: 20 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statCard: { flex: 1, gap: 4 },
  chartCard: { marginBottom: 16, gap: 8 },
  chartTitle: {},
  chartSubtitle: { marginBottom: 4 },
  chartWrapper: { marginLeft: -8, marginTop: 8 },
  emptyChart: { height: 100, alignItems: 'center', justifyContent: 'center' },
  pieRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 },
  pieCenter: { alignItems: 'center' },
  pieCenterAmount: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  legend: { flex: 1, gap: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendInfo: { flex: 1, gap: 1 },
});
