export type BillingCycle = 'weekly' | 'monthly' | 'yearly';

export interface Subscription {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  currency: string;
  billing_cycle: BillingCycle;
  next_billing_date: string; // ISO date string YYYY-MM-DD
  category: string | null;
  brand_color: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
}

export interface NotificationLog {
  id: string;
  subscription_id: string;
  sent_at: string;
  notification_type: string;
}

export interface UserProfile {
  id: string;
  onesignal_player_id: string | null;
  created_at: string;
}
