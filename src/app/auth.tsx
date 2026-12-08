import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';

// Landing route for the email sign-in link: kurip://auth?code=...
export default function AuthCallback() {
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const [error, setError] = useState<string | undefined>(params.error_description);

  useEffect(() => {
    if (!params.code) return;
    supabase.auth.exchangeCodeForSession(params.code).then(({ error }) => {
      if (error) setError(error.message);
      else {
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      }
    });
  }, [params.code]);

  return (
    <View style={styles.wrap}>
      {error ? (
        <Text style={styles.err}>Sign-in link didn't work: {error}. Request a new one from the same phone.</Text>
      ) : (
        <ActivityIndicator color="#fff" size="large" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  err: { color: '#ff8a80', fontSize: 16, textAlign: 'center' },
});
