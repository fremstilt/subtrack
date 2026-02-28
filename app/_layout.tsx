import '../global.css';
import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/auth';
import { useSubscriptionsStore } from '../store/subscriptions';
import { initOneSignal, syncPlayerIdToSupabase, listenForPlayerIdChanges } from '../lib/notifications';

export default function RootLayout() {
  const { session, setSession, isLoading } = useAuthStore();
  const { fetch, clear } = useSubscriptionsStore();
  const router = useRouter();
  const segments = useSegments();

  // ── Auth listener + OneSignal init ───────────────────────────────────────────
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetch(session.user.id);
        // Init OneSignal once we know who the user is
        initOneSignal();
        syncPlayerIdToSupabase(session.user.id);
      } else {
        clear();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // ── OneSignal player ID listener ──────────────────────────────────────────────
  // Runs whenever session changes — registers the change listener keyed to the user
  useEffect(() => {
    if (!session?.user?.id) return;
    return listenForPlayerIdChanges(session.user.id);
  }, [session?.user?.id]);

  // ── Deep link handler (magic link callback) ──────────────────────────────────
  useEffect(() => {
    const handleUrl = async ({ url }: { url: string }) => {
      if (url.includes('auth-callback') || url.includes('access_token') || url.includes('code=')) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(url);
        if (!error && data.session) {
          setSession(data.session);
        }
      }
    };

    // Handle deep link when app is already open
    const sub = Linking.addEventListener('url', handleUrl);

    // Handle deep link that opened the app
    Linking.getInitialURL().then((url) => {
      if (url) handleUrl({ url });
    });

    return () => sub.remove();
  }, []);

  // ── Auth guard ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'auth';

    if (!session && !inAuthGroup) {
      router.replace('/auth');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, segments, isLoading]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0A0A0F' } }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="auth" options={{ animation: 'fade' }} />
          <Stack.Screen name="subscription/[id]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="subscription/add" options={{ presentation: 'modal' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
