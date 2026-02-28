import { create } from 'zustand';
import type { Subscription } from '../types/database';
import {
  fetchSubscriptions,
  insertSubscription,
  updateSubscription,
  deleteSubscription,
} from '../lib/supabase';

interface SubscriptionsState {
  subscriptions: Subscription[];
  isLoading: boolean;
  error: string | null;

  fetch: (userId: string) => Promise<void>;
  add: (subscription: Omit<Subscription, 'id' | 'created_at'>) => Promise<void>;
  update: (id: string, updates: Partial<Omit<Subscription, 'id' | 'user_id' | 'created_at'>>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  toggleActive: (id: string) => Promise<void>;
  clear: () => void;
}

export const useSubscriptionsStore = create<SubscriptionsState>((set, get) => ({
  subscriptions: [],
  isLoading: false,
  error: null,

  fetch: async (userId) => {
    set({ isLoading: true, error: null });
    try {
      const subscriptions = await fetchSubscriptions(userId);
      set({ subscriptions, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  add: async (subscription) => {
    // Optimistic update
    const tempId = `temp-${Date.now()}`;
    const optimistic: Subscription = {
      ...subscription,
      id: tempId,
      created_at: new Date().toISOString(),
    };
    set((s) => ({ subscriptions: [...s.subscriptions, optimistic] }));

    try {
      const created = await insertSubscription(subscription);
      set((s) => ({
        subscriptions: s.subscriptions.map((sub) => (sub.id === tempId ? created : sub)),
      }));
    } catch (e) {
      // Roll back optimistic update
      set((s) => ({
        subscriptions: s.subscriptions.filter((sub) => sub.id !== tempId),
        error: (e as Error).message,
      }));
    }
  },

  update: async (id, updates) => {
    // Optimistic update
    set((s) => ({
      subscriptions: s.subscriptions.map((sub) =>
        sub.id === id ? { ...sub, ...updates } : sub
      ),
    }));

    try {
      const updated = await updateSubscription(id, updates);
      set((s) => ({
        subscriptions: s.subscriptions.map((sub) => (sub.id === id ? updated : sub)),
      }));
    } catch (e) {
      // Re-fetch to restore correct state
      const { subscriptions } = get();
      const original = subscriptions.find((s) => s.id === id);
      if (original) {
        set((s) => ({
          subscriptions: s.subscriptions.map((sub) => (sub.id === id ? original : sub)),
          error: (e as Error).message,
        }));
      }
    }
  },

  remove: async (id) => {
    // Optimistic remove
    const removed = get().subscriptions.find((s) => s.id === id);
    set((s) => ({ subscriptions: s.subscriptions.filter((sub) => sub.id !== id) }));

    try {
      await deleteSubscription(id);
    } catch (e) {
      // Roll back
      if (removed) {
        set((s) => ({ subscriptions: [...s.subscriptions, removed], error: (e as Error).message }));
      }
    }
  },

  toggleActive: async (id) => {
    const subscription = get().subscriptions.find((s) => s.id === id);
    if (!subscription) return;
    await get().update(id, { is_active: !subscription.is_active });
  },

  clear: () => set({ subscriptions: [], error: null }),
}));
