import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { listPages, subscribe } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors, handFont, handFontBold } from '@/lib/theme';
import type { Page } from '@/lib/types';

const statusLabel: Record<Page['status'], string> = {
  pending: 'Uploading…',
  reading: 'Reading handwriting…',
  researching: 'Finding links…',
  ready: '',
  error: 'Could not read',
};

export default function Notebook() {
  const { session, loading } = useSession();
  const [pages, setPages] = useState<Page[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setPages(await listPages(search));
    } catch (e) {
      console.warn(e);
    }
  }, [search]);

  useFocusEffect(useCallback(() => { if (session) load(); }, [session, load]));
  useEffect(() => (session ? subscribe(load) : undefined), [session, load]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!session) return <Redirect href="/login" />;

  return (
    <View style={{ flex: 1 }}>
      <TextInput style={styles.search} placeholder="Search your notebook" placeholderTextColor="#999" value={search} onChangeText={setSearch} returnKeyType="search" />
      <FlatList
        data={pages}
        keyExtractor={(p) => p.id}
        numColumns={2}
        contentContainerStyle={{ padding: 10, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListEmptyComponent={<Text style={styles.empty}>{search ? 'Nothing found.' : 'Scan your first notebook page, or jot a quick idea.'}</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => router.push(`/page/${item.id}`)}>
            <Text style={styles.date}>
              {item.page_date}
              {item.page_number ? `  · p.${item.page_number}` : ''}
            </Text>
            <Text style={styles.title} numberOfLines={2}>
              {item.title || (item.source === 'scan' ? 'Scanned page' : 'Quick note')}
            </Text>
            <Text style={styles.snippet} numberOfLines={4}>{item.raw_text}</Text>
            <Text style={styles.meta}>{item.source === 'scan' ? '📷 paper' : '✍️ quick'}  {statusLabel[item.status]}</Text>
          </Pressable>
        )}
      />
      <View style={styles.fabs}>
        <Pressable style={[styles.fab, { backgroundColor: colors.task }]} onPress={() => router.push('/capture')}>
          <Text style={styles.fabText}>＋ Idea</Text>
        </Pressable>
        <Pressable style={styles.fab} onPress={() => router.push('/scan')}>
          <Text style={styles.fabText}>📷 Scan page</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { margin: 10, marginBottom: 0, backgroundColor: '#3a3936', color: '#fff', borderRadius: 10, padding: 12, fontSize: 15 },
  card: { flex: 1, margin: 6, backgroundColor: colors.paper, borderRadius: 6, padding: 12, minHeight: 170, borderTopWidth: 6, borderTopColor: colors.spiral },
  date: { fontFamily: handFont, fontSize: 16, color: colors.inkSoft },
  title: { fontFamily: handFontBold, fontSize: 21, color: colors.ink, marginVertical: 2 },
  snippet: { fontFamily: handFont, fontSize: 16, color: colors.ink, flex: 1 },
  meta: { fontSize: 11, color: colors.inkSoft, marginTop: 6 },
  empty: { color: '#ccc', textAlign: 'center', marginTop: 80, fontSize: 16, paddingHorizontal: 30 },
  fabs: { position: 'absolute', bottom: 28, left: 16, right: 16, flexDirection: 'row', gap: 12 },
  fab: { flex: 1, backgroundColor: colors.pin, borderRadius: 30, paddingVertical: 16, alignItems: 'center', elevation: 6 },
  fabText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
