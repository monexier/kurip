import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ItemSheet } from '@/components/ItemSheet';
import { QuickPageView } from '@/components/QuickPageView';
import { ScanPageView } from '@/components/ScanPageView';
import { deletePage, getPage, reprocess, setItemDone, subscribe } from '@/lib/api';
import { colors } from '@/lib/theme';
import type { Item, Page } from '@/lib/types';

export default function PageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState<Page>();
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<string>();
  const [showText, setShowText] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await getPage(id);
      setPage(r.page);
      setItems(r.items);
    } catch (e) {
      console.warn(e);
    }
  }, [id]);

  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);

  if (!page) return <ActivityIndicator style={{ flex: 1 }} color="#fff" />;

  const pageWidth = Math.min(width - 24, 520);
  const selectedItem = items.find((i) => i.id === selected);
  const busy = page.status === 'pending' || page.status === 'reading' || page.status === 'researching';

  async function toggleDone(item: Item, done: boolean) {
    setItems((all) => all.map((i) => (i.id === item.id ? { ...i, done } : i)));
    await setItemDone(item.id, done).catch(console.warn);
  }

  function confirmDelete() {
    Alert.alert('Delete this page?', 'The photo and its notes will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deletePage(page!); router.back(); } },
    ]);
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: page.title || page.page_date }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {busy && (
          <View style={styles.banner}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.bannerText}>
              {page.status === 'researching' ? '  Finding links and research…' : '  Reading your handwriting…'}
            </Text>
          </View>
        )}
        {page.status === 'error' && <Text style={styles.err}>Couldn't read this page: {page.error}</Text>}

        {page.source === 'scan' ? (
          <ScanPageView page={page} items={items} width={pageWidth} selected={selected} onSelect={(i) => setSelected(i.id)} />
        ) : (
          <QuickPageView page={page} items={items} width={pageWidth} selected={selected} onSelect={(i) => setSelected(i.id)} />
        )}

        <View style={styles.actions}>
          {page.source === 'scan' && (
            <Pressable style={styles.action} onPress={() => setShowText((v) => !v)}>
              <Text style={styles.actionText}>{showText ? 'Hide text' : 'Show text'}</Text>
            </Pressable>
          )}
          {page.source === 'scan' && (
            <Pressable style={styles.action} onPress={() => reprocess(page.id).catch((e) => Alert.alert('Error', String(e)))}>
              <Text style={styles.actionText}>Re-read</Text>
            </Pressable>
          )}
          <Pressable style={styles.action} onPress={confirmDelete}>
            <Text style={[styles.actionText, { color: '#ff8a80' }]}>Delete</Text>
          </Pressable>
        </View>

        {showText && (
          <View style={styles.textCard}>
            {items.map((i, n) => (
              <Pressable key={i.id} onPress={() => setSelected(i.id)}>
                <Text style={styles.textLine}>
                  {n + 1}. {i.kind === 'task' ? (i.done ? '☑' : '☐') : i.kind === 'idea' ? '★' : '–'} {i.text}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
      <ItemSheet item={selectedItem} n={items.findIndex((i) => i.id === selected) + 1} onClose={() => setSelected(undefined)} onToggleDone={toggleDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { alignItems: 'center', padding: 12, paddingBottom: 60 },
  banner: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  bannerText: { color: '#fff' },
  err: { color: '#ff8a80', marginBottom: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  action: { backgroundColor: '#3a3936', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  actionText: { color: '#fff', fontWeight: '600' },
  textCard: { alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: 10, padding: 14, marginTop: 14 },
  textLine: { fontSize: 16, color: colors.ink, marginVertical: 4 },
});
