import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { pageImageUrl } from '@/lib/api';
import type { Item, Page } from '@/lib/types';
import { NotebookFrame } from './NotebookFrame';
import { Pin } from './Pin';

/** The original photo of the paper page, with pointers placed where each item is written. */
export function ScanPageView({ page, items, width, selected, onSelect }: { page: Page; items: Item[]; width: number; selected?: string; onSelect: (item: Item) => void }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (page.image_path) pageImageUrl(page.image_path).then(setUrl).catch(console.warn);
  }, [page.image_path]);

  const iw = page.image_width ?? 1050;
  const ih = page.image_height ?? 1480;
  const height = (width * ih) / iw;
  const scale = width / iw;

  return (
    <NotebookFrame width={width} height={height}>
      {url ? (
        <Image source={{ uri: url }} style={{ width, height }} contentFit="fill" transition={150} />
      ) : (
        <View style={[styles.loading, { width, height }]}>
          <ActivityIndicator />
        </View>
      )}
      {items.map((item, i) => {
        if (item.box_x == null || item.box_y == null || item.box_w == null) return null;
        const active = item.id === selected;
        return (
          <View key={item.id} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            {active && (
              <View
                pointerEvents="none"
                style={[
                  styles.highlight,
                  { left: item.box_x * scale - 3, top: item.box_y * scale - 3, width: item.box_w * scale + 6, height: (item.box_h ?? 0) * scale + 6 },
                ]}
              />
            )}
            <Pin
              item={item}
              n={i + 1}
              x={Math.min(width - 12, (item.box_x + item.box_w) * scale + 6)}
              y={Math.max(12, item.box_y * scale + 4)}
              active={active}
              onPress={() => onSelect(item)}
            />
          </View>
        );
      })}
    </NotebookFrame>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', justifyContent: 'center' },
  highlight: { position: 'absolute', borderWidth: 2, borderColor: '#E4572E', borderRadius: 4, backgroundColor: 'rgba(255,210,63,0.18)' },
});
