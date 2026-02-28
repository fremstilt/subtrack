import { upsertUserProfile } from './supabase';

// OneSignal requires native modules that are NOT available in Expo Go.
// We load it lazily so the app doesn't crash — functions are no-ops in Expo Go.
type OneSignalType = typeof import('react-native-onesignal').default;

let OS: OneSignalType | null = null;
try {
  OS = require('react-native-onesignal').default;
} catch {
  if (__DEV__) {
    console.warn('[OneSignal] Native module not available — use a dev build to test push notifications.');
  }
}

const APP_ID = process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID ?? '';

/**
 * Call once on app startup (after the user is authenticated).
 * No-op in Expo Go; works in dev/production builds.
 */
export function initOneSignal(): void {
  if (!OS || !APP_ID) return;
  OS.initialize(APP_ID);
  OS.Notifications.requestPermission(false);
}

/**
 * Read the current push subscription ID and persist it to user_profiles.
 */
export async function syncPlayerIdToSupabase(userId: string): Promise<void> {
  if (!OS || !APP_ID) return;
  const playerId = OS.User.pushSubscription.id;
  if (playerId) {
    await upsertUserProfile({ id: userId, onesignal_player_id: playerId });
  }
}

/**
 * Listen for push subscription ID changes and sync to Supabase automatically.
 * Returns a cleanup function.
 */
export function listenForPlayerIdChanges(userId: string): () => void {
  if (!OS || !APP_ID) return () => {};

  const listener = OS.User.pushSubscription.addEventListener(
    'change',
    (subscription: { id?: string }) => {
      if (subscription.id) {
        upsertUserProfile({ id: userId, onesignal_player_id: subscription.id }).catch(
          (err) => console.error('[OneSignal] Failed to sync player ID:', err)
        );
      }
    }
  );

  return () => OS!.User.pushSubscription.removeEventListener('change', listener);
}
