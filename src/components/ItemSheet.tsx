import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Markdown } from '@/components/Markdown';
import { colors } from '@/lib/theme';
import type { Item } from '@/lib/types';

/** Bottom sheet opened from a pointer: the item, its research note and links. */
export function ItemSheet({ item, n, onClose, onToggleDone }: { item?: Item; n: number; onClose: () => void; onToggleDone: (item: Item, done: boolean) => void }) {
  return (
    <Modal visible={!!item} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      {item && (
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.kind}>
            {n}. {item.kind.toUpperCase()}
          </Text>
          <Text style={styles.text}>{item.text}</Text>
          {item.kind === 'task' && (
            <View style={styles.doneRow}>
              <Text style={styles.label}>Done</Text>
              <Switch value={item.done} onValueChange={(v) => onToggleDone(item, v)} />
            </View>
          )}
          <ScrollView style={{ maxHeight: 360 }}>
            {item.research_status === 'pending' && (
              <View style={styles.row}>
                <ActivityIndicator size="small" />
                <Text style={styles.muted}>  Researching…</Text>
              </View>
            )}
            {item.research_status === 'error' && <Text style={styles.muted}>Research failed. Try re-reading the page.</Text>}
            {item.research ? (
              <View style={{ marginVertical: 8 }}>
                <Markdown text={item.research} style={styles.research} />
              </View>
            ) : null}
            {item.links.map((l) => (
              <Pressable key={l.url} onPress={() => Linking.openURL(l.url)} style={styles.link}>
                <Text style={styles.linkTitle} numberOfLines={2}>
                  🔗 {l.title}
                </Text>
                <Text style={styles.linkUrl} numberOfLines={1}>
                  {l.url}
                </Text>
              </Pressable>
            ))}
            {item.research_status === 'none' && <Text style={styles.muted}>No research needed for this one.</Text>}
          </ScrollView>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 20, paddingBottom: 36 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#ccc', marginBottom: 12 },
  kind: { fontSize: 12, fontWeight: '700', color: colors.pin, letterSpacing: 1 },
  text: { fontSize: 18, color: colors.ink, marginVertical: 8 },
  doneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  label: { fontSize: 15, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  muted: { color: colors.inkSoft, marginVertical: 8 },
  research: { fontSize: 15, lineHeight: 22, color: colors.ink },
  link: { paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#ddd' },
  linkTitle: { fontSize: 15, color: colors.task, fontWeight: '600' },
  linkUrl: { fontSize: 12, color: colors.inkSoft },
});
