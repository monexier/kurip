import { File } from 'expo-file-system';
import { supabase } from './supabase';
import type { Item, Page } from './types';
import { preparePageImage } from './image';

export async function listPages(search?: string): Promise<Page[]> {
  let q = supabase.from('pages').select('*').order('page_date', { ascending: false }).order('created_at', { ascending: false }).limit(200);
  if (search?.trim()) q = q.textSearch('search', search.trim().split(/\s+/).map((w) => `${w}:*`).join(' & '), { config: 'simple' });
  const { data, error } = await q;
  if (error) throw error;
  return data as Page[];
}

export async function getPage(id: string): Promise<{ page: Page; items: Item[] }> {
  const [{ data: page, error }, { data: items, error: e2 }] = await Promise.all([
    supabase.from('pages').select('*').eq('id', id).single(),
    supabase.from('items').select('*').eq('page_id', id).order('position'),
  ]);
  if (error) throw error;
  if (e2) throw e2;
  return { page: page as Page, items: (items ?? []) as Item[] };
}

/** Signed URL for showing a page photo (valid for an hour). */
export async function pageImageUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('pages').createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}

async function invoke(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('process-page', { body });
  if (error) throw error;
  return data as { page_id: string };
}

/** Upload a scanned page photo and ask the backend to read it. */
export async function uploadScan(localUri: string): Promise<string> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in');
  const img = await preparePageImage(localUri);
  const { data: page, error } = await supabase
    .from('pages')
    .insert({ source: 'scan', image_width: img.width, image_height: img.height, status: 'pending' })
    .select()
    .single();
  if (error) throw error;
  const path = `${auth.user.id}/${page.id}.jpg`;
  const bytes = await new File(img.uri).arrayBuffer();
  const up = await supabase.storage.from('pages').upload(path, bytes, { contentType: 'image/jpeg' });
  if (up.error) throw up.error;
  await supabase.from('pages').update({ image_path: path }).eq('id', page.id);
  // Processing continues on the server; the page view updates live.
  invoke({ page_id: page.id }).catch((e) => console.warn('process-page failed', e));
  return page.id as string;
}

export async function reprocess(pageId: string) {
  await invoke({ page_id: pageId });
}

export async function addQuickNote(text: string): Promise<string> {
  const r = await invoke({ text });
  return r.page_id;
}

export async function setItemDone(id: string, done: boolean) {
  const { error } = await supabase.from('items').update({ done }).eq('id', id);
  if (error) throw error;
}

export async function deletePage(page: Page) {
  if (page.image_path) await supabase.storage.from('pages').remove([page.image_path]);
  const { error } = await supabase.from('pages').delete().eq('id', page.id);
  if (error) throw error;
}

/** Re-run a callback whenever this user's pages or items change. */
export function subscribe(onChange: () => void) {
  const channel = supabase
    .channel(`changes-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pages' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
