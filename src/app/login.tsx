import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { isConfigured, supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

// Email one-time code sign-in: no password, and no deep-link setup needed.
export default function Login() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function send() {
    setBusy(true);
    setError(undefined);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  async function verify() {
    setBusy(true);
    setError(undefined);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) setError(error.message);
    else router.replace('/');
  }

  if (!isConfigured) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.h}>Almost there</Text>
        <Text style={styles.p}>Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env (see README), then restart.</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.h}>Your notebook, everywhere</Text>
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#888" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} editable={!sent} />
      {sent && <TextInput style={styles.input} placeholder="6-digit code from the email" placeholderTextColor="#888" keyboardType="number-pad" value={code} onChangeText={setCode} />}
      <Pressable style={styles.btn} onPress={sent ? verify : send} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{sent ? 'Sign in' : 'Email me a code'}</Text>}
      </Pressable>
      {error && <Text style={styles.err}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  h: { color: '#fff', fontSize: 24, fontWeight: '700', marginBottom: 8 },
  p: { color: '#ddd', fontSize: 15, lineHeight: 21 },
  input: { backgroundColor: colors.paper, borderRadius: 10, padding: 14, fontSize: 16, color: colors.ink },
  btn: { backgroundColor: colors.pin, borderRadius: 10, padding: 15, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  err: { color: '#ff8a80' },
});
