import * as Haptics from 'expo-haptics';
import { Redirect, router } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { addQuickNote } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors, handFont } from '@/lib/theme';

// Opened from the home-screen widget (kurip://capture) or the ＋ Idea button.
export default function Capture() {
  const { session, loading } = useSession();
  // The screen sits under the stack header, so the keyboard offset must include it or Save ends up under the keyboard.
  const headerHeight = useHeaderHeight();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (loading) return null;
  if (!session) return <Redirect href="/login" />;

  async function save() {
    if (!text.trim()) return;
    setBusy(true);
    setError(undefined);
    try {
      const id = await addQuickNote(text);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(`/page/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={styles.wrap}>
      <View style={styles.paper}>
        <TextInput
          style={styles.input}
          autoFocus
          multiline
          placeholder="Idea, task, anything… (tap 🎤 on your keyboard to speak)"
          placeholderTextColor="#9a9486"
          value={text}
          onChangeText={setText}
        />
      </View>
      <Pressable style={[styles.btn, !text.trim() && { opacity: 0.5 }]} onPress={save} disabled={busy || !text.trim()}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save to notebook</Text>}
      </Pressable>
      {error && <Text style={styles.err}>{error}</Text>}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, gap: 12 },
  paper: { flex: 1, backgroundColor: colors.paper, borderRadius: 8, padding: 16, borderTopWidth: 8, borderTopColor: colors.spiral },
  input: { flex: 1, fontFamily: handFont, fontSize: 26, color: colors.ink, textAlignVertical: 'top' },
  btn: { backgroundColor: colors.pin, borderRadius: 12, padding: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  err: { color: '#ff8a80' },
});
