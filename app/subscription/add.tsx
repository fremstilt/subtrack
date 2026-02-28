import { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Text } from '../../components/ui/Text';
import { Button } from '../../components/ui/Button';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { Colors } from '../../constants/colors';
import { CATEGORIES, PRESET_COLORS } from '../../constants/categories';
import { getBrandSuggestion } from '../../constants/colors';
import { useSubscriptionsStore } from '../../store/subscriptions';
import { useAuthStore } from '../../store/auth';
import { formatShortDate } from '../../lib/utils';
import type { BillingCycle } from '../../types/database';

const BILLING_OPTIONS = [
  { label: 'Weekly', value: 'weekly' as BillingCycle },
  { label: 'Monthly', value: 'monthly' as BillingCycle },
  { label: 'Yearly', value: 'yearly' as BillingCycle },
];

const CURRENCIES = ['USD', 'EUR', 'GBP', 'NOK', 'SEK', 'DKK', 'CHF', 'CAD', 'AUD', 'JPY'];

export default function AddSubscriptionScreen() {
  const router = useRouter();
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const { session } = useAuthStore();
  const { subscriptions, add, update } = useSubscriptionsStore();

  const editing = subscriptions.find((s) => s.id === editId);

  // ── Form state ───────────────────────────────────────────────────────────────
  const [name, setName] = useState(editing?.name ?? '');
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '');
  const [currency, setCurrency] = useState(editing?.currency ?? 'USD');
  const [cycle, setCycle] = useState<BillingCycle>(editing?.billing_cycle ?? 'monthly');
  const [nextDate, setNextDate] = useState<Date>(
    editing ? new Date(editing.next_billing_date) : nextMonth()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [category, setCategory] = useState<string>(editing?.category ?? 'Other');
  const [brandColor, setBrandColor] = useState<string>(
    editing?.brand_color ?? Colors.accentPrimary
  );
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; amount?: string; save?: string }>({});

  // ── Brand auto-suggest ───────────────────────────────────────────────────────
  useEffect(() => {
    if (editing) return; // Don't override when editing
    const suggestion = getBrandSuggestion(name);
    if (suggestion) {
      setBrandColor(suggestion.color);
      setCategory(suggestion.category);
    }
  }, [name]);

  // ── Save ─────────────────────────────────────────────────────────────────────
  async function handleSave() {
    const trimmedName = name.trim();
    const parsedAmount = parseFloat(amount);

    // Inline validation
    const nextErrors: typeof errors = {};
    if (!trimmedName) nextErrors.name = 'Name is required';
    if (isNaN(parsedAmount) || parsedAmount <= 0) nextErrors.amount = 'Enter a valid amount greater than 0';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    if (!session?.user?.id) return;

    setIsSaving(true);
    try {
      const base = {
        name: trimmedName,
        amount: parsedAmount,
        currency,
        billing_cycle: cycle,
        next_billing_date: nextDate.toISOString().split('T')[0],
        category,
        brand_color: brandColor,
        notes: notes.trim() || null,
        is_active: editing?.is_active ?? true,
      };

      if (editing) {
        await update(editing.id, base);
      } else {
        await add({ user_id: session.user.id, ...base });
      }
      router.back();
    } catch {
      setErrors({ save: 'Failed to save. Please try again.' });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Screen safe={false}>
      {/* Handle bar */}
      <View style={styles.handle} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
        >
          {/* Title row */}
          <View style={styles.titleRow}>
            <Text variant="subheading">{editing ? 'Edit Subscription' : 'Add Subscription'}</Text>
            <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
              <Text variant="caption" color="secondary">Cancel</Text>
            </TouchableOpacity>
          </View>

          {/* ── Name ─────────────────────────────────────────────────────────── */}
          <Field label="Name" error={errors.name}>
            <TextInput
              style={[styles.input, errors.name && styles.inputError]}
              value={name}
              onChangeText={(v) => { setName(v); if (errors.name) setErrors((e) => ({ ...e, name: undefined })); }}
              placeholder="e.g. Netflix, Spotify…"
              placeholderTextColor={Colors.textSecondary}
              autoCapitalize="words"
              returnKeyType="next"
            />
          </Field>

          {/* ── Amount + Currency ─────────────────────────────────────────────── */}
          <Field label="Amount" error={errors.amount}>
            <View style={styles.amountRow}>
              <TextInput
                style={[styles.input, styles.amountInput, errors.amount && styles.inputError]}
                value={amount}
                onChangeText={(v) => { setAmount(v); if (errors.amount) setErrors((e) => ({ ...e, amount: undefined })); }}
                placeholder="0.00"
                placeholderTextColor={Colors.textSecondary}
                keyboardType="decimal-pad"
                returnKeyType="done"
              />
              {/* Currency picker — horizontal scroll */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.currencyList}
              >
                {CURRENCIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCurrency(c)}
                    style={[styles.currencyChip, currency === c && styles.currencyChipActive]}
                    activeOpacity={0.7}
                  >
                    <Text
                      variant="caption"
                      style={[styles.currencyLabel, currency === c && styles.currencyLabelActive]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </Field>

          {/* ── Billing cycle ─────────────────────────────────────────────────── */}
          <Field label="Billing Cycle">
            <SegmentedControl options={BILLING_OPTIONS} value={cycle} onChange={setCycle} />
          </Field>

          {/* ── Next billing date ─────────────────────────────────────────────── */}
          <Field label="Next Billing Date">
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              style={styles.dateButton}
              activeOpacity={0.7}
            >
              <Text style={styles.dateText}>{formatShortDate(nextDate.toISOString())}</Text>
              <Text variant="caption" color="secondary">Tap to change</Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={nextDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={new Date()}
                onChange={(_, date) => {
                  setShowDatePicker(Platform.OS === 'ios');
                  if (date) setNextDate(date);
                }}
              />
            )}
            {showDatePicker && Platform.OS === 'ios' && (
              <TouchableOpacity
                onPress={() => setShowDatePicker(false)}
                style={styles.doneDateButton}
                activeOpacity={0.8}
              >
                <Text style={styles.doneDateText}>Done</Text>
              </TouchableOpacity>
            )}
          </Field>

          {/* ── Category ──────────────────────────────────────────────────────── */}
          <Field label="Category">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipList}
            >
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.chip, category === cat && styles.chipActive]}
                  activeOpacity={0.7}
                >
                  <Text
                    variant="caption"
                    style={[styles.chipLabel, category === cat && styles.chipLabelActive]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Field>

          {/* ── Brand color ───────────────────────────────────────────────────── */}
          <Field label="Color">
            <View style={styles.colorGrid}>
              {PRESET_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setBrandColor(c)}
                  style={[styles.colorSwatch, { backgroundColor: c }, brandColor === c && styles.colorSwatchActive]}
                  activeOpacity={0.8}
                />
              ))}
            </View>
          </Field>

          {/* ── Notes ────────────────────────────────────────────────────────── */}
          <Field label="Notes (optional)">
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Any notes…"
              placeholderTextColor={Colors.textSecondary}
              multiline
              numberOfLines={3}
              returnKeyType="done"
            />
          </Field>

          {/* ── Save ─────────────────────────────────────────────────────────── */}
          {errors.save && (
            <Text style={styles.errorText}>{errors.save}</Text>
          )}
          <Button
            label={editing ? 'Save Changes' : 'Add Subscription'}
            onPress={handleSave}
            loading={isSaving}
            style={styles.saveButton}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// ── Helper component ─────────────────────────────────────────────────────────
function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <View style={styles.field}>
      <Text variant="caption" color="secondary" style={styles.fieldLabel}>{label}</Text>
      {children}
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

function nextMonth(): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d;
}

const styles = StyleSheet.create({
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  scroll: {
    paddingHorizontal: 24,
    paddingBottom: 48,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 8,
  },
  field: {
    marginBottom: 20,
    gap: 8,
  },
  fieldLabel: {
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontSize: 11,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: Colors.textPrimary,
    fontSize: 15,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 12,
    marginTop: -4,
  },
  amountRow: {
    gap: 10,
  },
  amountInput: {
    flex: 0,
  },
  currencyList: {
    gap: 8,
    paddingVertical: 2,
  },
  currencyChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  currencyChipActive: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
  },
  currencyLabel: {
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  currencyLabelActive: {
    color: '#fff',
    fontWeight: '600',
  },
  dateButton: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  doneDateButton: {
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.accentPrimary,
    borderRadius: 8,
  },
  doneDateText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  chipList: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
  },
  chipLabel: {
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  chipLabelActive: {
    color: '#fff',
    fontWeight: '600',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  colorSwatchActive: {
    borderWidth: 3,
    borderColor: '#fff',
  },
  notesInput: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  saveButton: {
    marginTop: 8,
  },
});
