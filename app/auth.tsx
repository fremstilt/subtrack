import { useState } from 'react';
import {
  View, TextInput, StyleSheet, KeyboardAvoidingView,
  Platform, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../components/ui/Text';
import { Button } from '../components/ui/Button';
import { Colors } from '../constants/colors';
import { supabase } from '../lib/supabase';

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || !password) return;
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    setLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
    }
    // On success, auth listener in _layout.tsx handles navigation
  }

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#1C1530', '#0A0A0F']} style={StyleSheet.absoluteFill} />
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Brand */}
        <View style={styles.brandRow}>
          <View style={styles.logoMark} />
          <Text variant="subheading">SubTrack</Text>
        </View>

        <View style={styles.form}>
          <Text variant="heading" style={styles.headline}>
            Welcome back.
          </Text>
          <Text variant="body" color="secondary" style={styles.sub}>
            Sign in to your account.
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={Colors.textSecondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={Colors.textSecondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />

          <Button
            label="Sign In"
            onPress={handleSubmit}
            loading={loading}
            disabled={!email.trim() || password.length < 6}
            style={styles.cta}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 48,
  },
  logoMark: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.accentPrimary,
  },
  headline: {
    marginBottom: 12,
  },
  sub: {
    marginBottom: 32,
    lineHeight: 22,
  },
  form: {
    width: '100%',
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.textPrimary,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cta: {
    width: '100%',
    marginTop: 4,
  },
});
