import * as Linking from 'expo-linking';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

const looksLikeEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

// Go home and drop any sign-in screens left in the history, so Back doesn't return here.
function goHome() {
  if (router.canDismiss()) router.dismissAll();
  router.replace('/');
}

// Sign in with a one-time email code (no password needed), or with a password.
export default function Login() {
  const { session } = useSession();
  const [mode, setMode] = useState<'code' | 'password'>('code');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (session) return <Redirect href="/" />;

  async function run(fn: () => Promise<{ error: { message: string } | null }>, onOk: () => void) {
    if (!looksLikeEmail(email)) return setError('Enter a valid email address.');
    if (mode === 'password' && !password) return setError('Enter your password.');
    setBusy(true);
    setError(undefined);
    const { error } = await fn();
    setBusy(false);
    if (error) setError(error.message);
    else onOk();
  }

  const send = () => run(() => supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: Linking.createURL('auth') } }), () => setSent(true));
  const verify = () =>
    !code.trim()
      ? setError('Type the code from the email, or tap the link in it.')
      : run(() => supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' }), goHome);
  const signInPassword = () =>
    run(() => supabase.auth.signInWithPassword({ email: email.trim(), password }), goHome);

  const primary = mode === 'password' ? signInPassword : sent ? verify : send;
  const label = mode === 'password' ? 'Sign in' : sent ? 'Sign in' : 'Email me a code';

  return (
    <View style={styles.wrap}>
      <Text style={styles.h}>Your notebook, everywhere</Text>
      <TextInput
        testID="email"
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#888"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        editable={!sent}
      />
      {mode === 'code' && sent && (
        <TextInput testID="code" style={styles.input} placeholder="Or type the code, if the email has one" placeholderTextColor="#888" keyboardType="number-pad" value={code} onChangeText={setCode} />
      )}
      {mode === 'password' && (
        <TextInput testID="password" style={styles.input} placeholder="Password" placeholderTextColor="#888" secureTextEntry value={password} onChangeText={setPassword} />
      )}
      <Pressable testID="submit" style={styles.btn} onPress={primary} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{label}</Text>}
      </Pressable>
      {error && <Text style={styles.err}>{error}</Text>}
      {mode === 'code' && sent && <Text style={styles.note}>Check your email on this phone and tap the sign-in link. It opens Kurip.</Text>}
      <Pressable
        onPress={() => {
          setMode(mode === 'code' ? 'password' : 'code');
          setSent(false);
          setError(undefined);
        }}
      >
        <Text style={styles.switch}>{mode === 'code' ? 'Use a password instead' : 'Use an email code instead'}</Text>
      </Pressable>
      {sent && (
        <Pressable onPress={() => setSent(false)}>
          <Text style={styles.switch}>Change email</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  h: { color: '#fff', fontSize: 24, fontWeight: '700', marginBottom: 8 },
  input: { backgroundColor: colors.paper, borderRadius: 10, padding: 14, fontSize: 16, color: colors.ink },
  btn: { backgroundColor: colors.pin, borderRadius: 10, padding: 15, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  err: { color: '#ff8a80' },
  note: { color: '#ddd', fontSize: 15, lineHeight: 21 },
  switch: { color: '#bbb', textAlign: 'center', marginTop: 8, textDecorationLine: 'underline' },
});
