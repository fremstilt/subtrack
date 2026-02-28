import type { BillingCycle } from '../types/database';

// ─── Currency formatting ───────────────────────────────────────────────────────

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ─── Billing cycle helpers ─────────────────────────────────────────────────────

/** Convert any billing cycle amount to a monthly equivalent */
export function toMonthlyAmount(amount: number, cycle: BillingCycle): number {
  switch (cycle) {
    case 'weekly':  return amount * 52 / 12;
    case 'monthly': return amount;
    case 'yearly':  return amount / 12;
  }
}

/** Label for billing cycle */
export function billingCycleLabel(cycle: BillingCycle): string {
  switch (cycle) {
    case 'weekly':  return 'Weekly';
    case 'monthly': return 'Monthly';
    case 'yearly':  return 'Yearly';
  }
}

// ─── Date helpers ──────────────────────────────────────────────────────────────

/** Days until a date from today */
export function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

/** Format a date string as "Mar 15" */
export function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/** Compute the previous N billing dates backwards from a given date */
export function getPastBillingDates(
  nextBillingDate: string,
  cycle: BillingCycle,
  count: number
): string[] {
  const dates: string[] = [];
  const base = new Date(nextBillingDate);

  for (let i = 1; i <= count; i++) {
    const d = new Date(base);
    switch (cycle) {
      case 'monthly': d.setMonth(d.getMonth() - i); break;
      case 'yearly':  d.setFullYear(d.getFullYear() - i); break;
      case 'weekly':  d.setDate(d.getDate() - i * 7); break;
    }
    dates.push(d.toISOString().split('T')[0]);
  }

  return dates;
}

/** Days until label — "Today", "Tomorrow", "In N days", or "X days ago" */
export function daysUntilLabel(dateStr: string): string {
  const days = daysUntil(dateStr);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 0)   return `In ${days} days`;
  return `${Math.abs(days)} days ago`;
}

// ─── Color helpers ─────────────────────────────────────────────────────────────

/** Add alpha to a hex color */
export function hexWithAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Total monthly spend across all active subscriptions */
export function totalMonthlySpend(
  subscriptions: Array<{ amount: number; billing_cycle: BillingCycle; is_active: boolean }>
): number {
  return subscriptions
    .filter((s) => s.is_active)
    .reduce((sum, s) => sum + toMonthlyAmount(s.amount, s.billing_cycle), 0);
}
