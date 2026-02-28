import {
  formatCurrency,
  toMonthlyAmount,
  billingCycleLabel,
  daysUntil,
  formatShortDate,
  getPastBillingDates,
  daysUntilLabel,
  hexWithAlpha,
  totalMonthlySpend,
} from '../lib/utils';

// ─── formatCurrency ────────────────────────────────────────────────────────────

describe('formatCurrency', () => {
  it('formats USD correctly', () => {
    expect(formatCurrency(9.99, 'USD')).toBe('$9.99');
  });

  it('formats EUR correctly', () => {
    expect(formatCurrency(14.99, 'EUR')).toBe('€14.99');
  });

  it('defaults to USD when currency is omitted', () => {
    expect(formatCurrency(100)).toBe('$100.00');
  });

  it('rounds to 2 decimal places', () => {
    expect(formatCurrency(1.005, 'USD')).toBe('$1.01');
  });

  it('handles zero', () => {
    expect(formatCurrency(0, 'USD')).toBe('$0.00');
  });
});

// ─── toMonthlyAmount ──────────────────────────────────────────────────────────

describe('toMonthlyAmount', () => {
  it('returns the amount unchanged for monthly billing', () => {
    expect(toMonthlyAmount(9.99, 'monthly')).toBeCloseTo(9.99);
  });

  it('divides by 12 for yearly billing', () => {
    expect(toMonthlyAmount(120, 'yearly')).toBeCloseTo(10);
  });

  it('multiplies by 52/12 for weekly billing', () => {
    expect(toMonthlyAmount(10, 'weekly')).toBeCloseTo(43.33, 1);
  });
});

// ─── billingCycleLabel ────────────────────────────────────────────────────────

describe('billingCycleLabel', () => {
  it('returns Weekly for weekly', () => expect(billingCycleLabel('weekly')).toBe('Weekly'));
  it('returns Monthly for monthly', () => expect(billingCycleLabel('monthly')).toBe('Monthly'));
  it('returns Yearly for yearly', () => expect(billingCycleLabel('yearly')).toBe('Yearly'));
});

// ─── daysUntil ────────────────────────────────────────────────────────────────

describe('daysUntil', () => {
  function dateOffset(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  it('returns 0 for today', () => {
    expect(daysUntil(dateOffset(0))).toBe(0);
  });

  it('returns 1 for tomorrow', () => {
    expect(daysUntil(dateOffset(1))).toBe(1);
  });

  it('returns -1 for yesterday', () => {
    expect(daysUntil(dateOffset(-1))).toBe(-1);
  });

  it('returns 30 for 30 days from now', () => {
    expect(daysUntil(dateOffset(30))).toBe(30);
  });
});

// ─── daysUntilLabel ───────────────────────────────────────────────────────────

describe('daysUntilLabel', () => {
  function dateOffset(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  it('returns "Today" for 0 days', () => {
    expect(daysUntilLabel(dateOffset(0))).toBe('Today');
  });

  it('returns "Tomorrow" for 1 day', () => {
    expect(daysUntilLabel(dateOffset(1))).toBe('Tomorrow');
  });

  it('returns "In N days" for future dates', () => {
    expect(daysUntilLabel(dateOffset(5))).toBe('In 5 days');
  });

  it('returns "N days ago" for past dates', () => {
    expect(daysUntilLabel(dateOffset(-3))).toBe('3 days ago');
  });
});

// ─── getPastBillingDates ──────────────────────────────────────────────────────

describe('getPastBillingDates', () => {
  const base = '2025-06-15';

  it('returns correct monthly past dates', () => {
    const dates = getPastBillingDates(base, 'monthly', 3);
    expect(dates).toEqual(['2025-05-15', '2025-04-15', '2025-03-15']);
  });

  it('returns correct yearly past dates', () => {
    const dates = getPastBillingDates(base, 'yearly', 2);
    expect(dates).toEqual(['2024-06-15', '2023-06-15']);
  });

  it('returns correct weekly past dates', () => {
    const dates = getPastBillingDates(base, 'weekly', 2);
    expect(dates).toEqual(['2025-06-08', '2025-06-01']);
  });

  it('returns empty array for count 0', () => {
    expect(getPastBillingDates(base, 'monthly', 0)).toHaveLength(0);
  });
});

// ─── hexWithAlpha ─────────────────────────────────────────────────────────────

describe('hexWithAlpha', () => {
  it('converts hex to rgba with correct alpha', () => {
    expect(hexWithAlpha('#FF0000', 0.5)).toBe('rgba(255,0,0,0.5)');
  });

  it('handles black', () => {
    expect(hexWithAlpha('#000000', 1)).toBe('rgba(0,0,0,1)');
  });

  it('handles white', () => {
    expect(hexWithAlpha('#FFFFFF', 0)).toBe('rgba(255,255,255,0)');
  });
});

// ─── totalMonthlySpend ────────────────────────────────────────────────────────

describe('totalMonthlySpend', () => {
  it('sums only active subscriptions', () => {
    const subs = [
      { amount: 10, billing_cycle: 'monthly' as const, is_active: true },
      { amount: 120, billing_cycle: 'yearly' as const, is_active: true },  // = 10/mo
      { amount: 50, billing_cycle: 'monthly' as const, is_active: false }, // paused — excluded
    ];
    expect(totalMonthlySpend(subs)).toBeCloseTo(20);
  });

  it('returns 0 when no subscriptions', () => {
    expect(totalMonthlySpend([])).toBe(0);
  });

  it('returns 0 when all are paused', () => {
    const subs = [
      { amount: 9.99, billing_cycle: 'monthly' as const, is_active: false },
    ];
    expect(totalMonthlySpend(subs)).toBe(0);
  });
});
