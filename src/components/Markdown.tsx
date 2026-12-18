import { Linking, StyleSheet, Text, View, type TextStyle } from 'react-native';
import { colors } from '@/lib/theme';

// Renders the small slice of Markdown the research notes use: headings, bullet lists
// (nested by indent), **bold**, *italic*, `code` and [links](https://...). Anything else shows as plain text.

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|`[^`]+`|\*[^*\s][^*]*\*)/g;

function Inline({ text, style }: { text: string; style?: TextStyle }) {
  const parts = text.split(INLINE).filter(Boolean);
  return (
    <Text style={style}>
      {parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return <Text key={i} style={styles.bold}>{p.slice(2, -2)}</Text>;
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(p);
        if (link) {
          const url = link[2];
          return (
            <Text key={i} style={styles.link} onPress={() => /^https?:\/\//.test(url) && Linking.openURL(url)}>
              {link[1]}
            </Text>
          );
        }
        if (p.startsWith('`') && p.endsWith('`') && p.length > 2) return <Text key={i} style={styles.code}>{p.slice(1, -1)}</Text>;
        if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <Text key={i} style={styles.italic}>{p.slice(1, -1)}</Text>;
        return p;
      })}
    </Text>
  );
}

export function Markdown({ text, style }: { text: string; style?: TextStyle }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return (
    <View style={styles.wrap}>
      {lines.map((raw, i) => {
        if (!raw.trim()) return <View key={i} style={styles.gap} />;
        const heading = /^\s*#{1,6}\s+(.*)$/.exec(raw);
        if (heading) return <Inline key={i} text={heading[1]} style={{ ...style, ...styles.heading }} />;
        const bullet = /^(\s*)(?:[-*•]|\d+[.)])\s+(.*)$/.exec(raw);
        if (bullet) {
          const depth = Math.min(Math.floor(bullet[1].replace(/\t/g, '  ').length / 2), 3);
          const ordered = /^\s*\d/.test(raw);
          return (
            <View key={i} style={[styles.bulletRow, { paddingLeft: depth * 16 }]}>
              <Text style={[style, styles.dot]}>{ordered ? raw.trim().split(/\s/)[0] : depth ? '◦' : '•'}</Text>
              <Inline text={bullet[2]} style={{ ...style, flex: 1 }} />
            </View>
          );
        }
        return <Inline key={i} text={raw.trim()} style={style} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 2 },
  gap: { height: 6 },
  heading: { fontWeight: '700', marginTop: 4 },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  code: { fontFamily: 'monospace' },
  link: { color: colors.task, textDecorationLine: 'underline' },
  bulletRow: { flexDirection: 'row', gap: 8 },
  dot: { minWidth: 12 },
});
