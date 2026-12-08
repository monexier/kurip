import * as ImagePicker from 'expo-image-picker';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DocumentScanner, { ScanDocumentResponseStatus } from 'react-native-document-scanner-plugin';
import { uploadScan } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';

// Opens the camera with automatic page edge detection and crop (Google ML Kit on Android).
// Several pages can be scanned in one go.
export default function Scan() {
  const { session, loading } = useSession();
  const [status, setStatus] = useState<string>();
  const [error, setError] = useState<string>();
  const started = useRef(false);

  async function handle(uris: string[]) {
    if (!uris.length) return;
    const ids: string[] = [];
    for (let i = 0; i < uris.length; i++) {
      setStatus(`Uploading page ${i + 1} of ${uris.length}…`);
      ids.push(await uploadScan(uris[i]));
    }
    if (ids.length === 1) router.replace(`/page/${ids[0]}`);
    else router.replace('/');
  }

  async function scan() {
    setError(undefined);
    try {
      if (Platform.OS === 'web') return pick();
      const res = await DocumentScanner.scanDocument({ croppedImageQuality: 95, maxNumDocuments: 10 });
      if (res.status === ScanDocumentResponseStatus.Cancel || !res.scannedImages?.length) {
        setStatus(undefined);
        return;
      }
      await handle(res.scannedImages);
    } catch (e) {
      setStatus(undefined);
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function pick() {
    setError(undefined);
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 1 });
      if (res.canceled) return;
      await handle(res.assets.map((a) => a.uri));
    } catch (e) {
      setStatus(undefined);
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  useEffect(() => {
    if (session && !started.current) {
      started.current = true;
      scan();
    }
  }, [session]);

  if (loading) return <ActivityIndicator color="#fff" size="large" style={{ flex: 1 }} />;
  if (!session) return <Redirect href="/login" />;

  return (
    <View style={styles.wrap}>
      {status ? (
        <>
          <ActivityIndicator color="#fff" size="large" />
          <Text style={styles.p}>{status}</Text>
        </>
      ) : (
        <>
          <Text style={styles.tip}>Tip: write the date and a page number in a corner of each page. Use ☐ for tasks and ★ for ideas.</Text>
          <Pressable style={styles.btn} onPress={scan}>
            <Text style={styles.btnText}>📷 Scan with camera</Text>
          </Pressable>
          <Pressable style={[styles.btn, { backgroundColor: '#555' }]} onPress={pick}>
            <Text style={styles.btnText}>🖼 Pick from gallery</Text>
          </Pressable>
          {error && <Text style={styles.err}>{error}</Text>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, justifyContent: 'center', gap: 14 },
  p: { color: '#fff', textAlign: 'center', marginTop: 12 },
  tip: { color: '#ccc', fontSize: 15, lineHeight: 21, marginBottom: 12 },
  btn: { backgroundColor: colors.pin, borderRadius: 12, padding: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  err: { color: '#ff8a80' },
});
