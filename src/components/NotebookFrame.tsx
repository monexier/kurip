import { StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '@/lib/theme';

/** A paper page with spiral rings along the top, like an A6 spiral notebook. */
export function NotebookFrame({ width, height, children, style }: { width: number; height: number; children?: React.ReactNode; style?: ViewStyle }) {
  const rings = Math.max(6, Math.floor(width / 22));
  return (
    <View style={[{ width, height: height + 14 }, style]}>
      <View style={[styles.paper, { width, height, marginTop: 14 }]}>{children}</View>
      <View style={styles.rings} pointerEvents="none">
        {Array.from({ length: rings }).map((_, i) => (
          <View key={i} style={styles.ring} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: colors.paper,
    borderRadius: 6,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.paperEdge,
  },
  rings: { position: 'absolute', top: 0, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' },
  ring: { width: 8, height: 24, borderRadius: 4, borderWidth: 2, borderColor: colors.spiral, backgroundColor: 'transparent' },
});
