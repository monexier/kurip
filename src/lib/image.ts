import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// Claude Opus 5.5 reads images up to 2576 px on the long edge and 4784 visual tokens
// (one token per 28x28 tile). Sending an image that already fits means the pixel
// coordinates Claude returns for each item match our stored image exactly.
const MAX_EDGE = 2576;
const MAX_TOKENS = 4784;

function fits(w: number, h: number) {
  return (
    Math.ceil(w / 28) * 28 <= MAX_EDGE &&
    Math.ceil(h / 28) * 28 <= MAX_EDGE &&
    Math.ceil(w / 28) * Math.ceil(h / 28) <= MAX_TOKENS
  );
}

export function claudeSize(width: number, height: number): { width: number; height: number } {
  if (fits(width, height)) return { width, height };
  if (height > width) {
    const r = claudeSize(height, width);
    return { width: r.height, height: r.width };
  }
  const aspect = width / height;
  let lo = 1;
  let hi = width;
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid, Math.max(Math.round(mid / aspect), 1))) lo = mid;
    else hi = mid;
  }
  return { width: lo, height: Math.max(Math.round(lo / aspect), 1) };
}

/** Resize a scanned page to the largest size Claude reads without downscaling. */
export async function preparePageImage(uri: string) {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const target = claudeSize(original.width, original.height);
  const ctx = ImageManipulator.manipulate(uri);
  if (target.width !== original.width) ctx.resize({ width: target.width, height: target.height });
  const ref = await ctx.renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}
