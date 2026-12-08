import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '@/lib/theme';
import type { Item } from '@/lib/types';

/** Small numbered pointer placed on the page next to an item. */
export function Pin({ item, n, x, y, onPress, active }: { item: Item; n: number; x: number; y: number; onPress: () => void; active?: boolean }) {
  const color = item.kind === 'task' ? colors.task : item.kind === 'idea' ? colors.idea : colors.note;
  const hasResearch = item.research_status === 'ready' && (item.links.length > 0 || !!item.research);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityLabel={`Pointer ${n}: ${item.text}`}
      style={[styles.pin, { left: x - 11, top: y - 11, backgroundColor: color, transform: [{ scale: active ? 1.25 : 1 }] }]}
    >
      <Text style={styles.n}>{n}</Text>
      {hasResearch && <Text style={styles.dot}>●</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pin: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  n: { color: '#fff', fontSize: 11, fontWeight: '700' },
  dot: { position: 'absolute', top: -7, right: -5, color: '#FFD23F', fontSize: 10 },
});
