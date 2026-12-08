import { Pressable, StyleSheet, Text, View } from 'react-native';
import { A6_RATIO, colors, handFont, handFontBold } from '@/lib/theme';
import type { Item, Page } from '@/lib/types';
import { NotebookFrame } from './NotebookFrame';
import { Pin } from './Pin';

/** A note typed on the phone, drawn as a handwritten notebook page. */
export function QuickPageView({ page, items, width, selected, onSelect }: { page: Page; items: Item[]; width: number; selected?: string; onSelect: (item: Item) => void }) {
  const height = width * A6_RATIO;
  const fs = Math.max(18, width / 15);
  return (
    <NotebookFrame width={width} height={height}>
      <View style={styles.inner}>
        <Text style={[styles.date, { fontSize: fs * 0.8 }]}>{page.page_date}</Text>
        {page.title ? <Text style={[styles.title, { fontSize: fs * 1.1 }]}>{page.title}</Text> : null}
        {items.length === 0 && <Text style={[styles.line, { fontSize: fs }]}>{page.raw_text}</Text>}
        {items.map((item, i) => (
          <Pressable key={item.id} onPress={() => onSelect(item)} style={styles.row}>
            <Text style={[styles.line, { fontSize: fs }, item.done && styles.done, item.id === selected && styles.selected]}>
              {item.kind === 'task' ? (item.done ? '☑ ' : '☐ ') : item.kind === 'idea' ? '★ ' : '– '}
              {item.text}
            </Text>
            <View style={styles.pinSlot}>
              <Pin item={item} n={i + 1} x={11} y={14} onPress={() => onSelect(item)} active={item.id === selected} />
            </View>
          </Pressable>
        ))}
      </View>
    </NotebookFrame>
  );
}

const styles = StyleSheet.create({
  inner: { padding: 22, paddingTop: 26 },
  date: { fontFamily: handFont, color: colors.inkSoft, textAlign: 'right' },
  title: { fontFamily: handFontBold, color: colors.ink, marginBottom: 6, textDecorationLine: 'underline' },
  row: { flexDirection: 'row', alignItems: 'flex-start', marginVertical: 2 },
  line: { flex: 1, fontFamily: handFont, color: colors.ink, lineHeight: undefined },
  done: { textDecorationLine: 'line-through', color: colors.inkSoft },
  selected: { backgroundColor: 'rgba(255,210,63,0.3)' },
  pinSlot: { width: 26, height: 28 },
});
