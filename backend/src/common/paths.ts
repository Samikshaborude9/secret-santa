import { tmpdir } from 'os';
import { isAbsolute, join, resolve, sep } from 'path';

/** Absolute path of the folder user uploads are stored in (backend/uploads by default). */
export function uploadRoot(): string {
  const onVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.cwd().startsWith('/var/task'));
  const configured = process.env.UPLOAD_DIR;
  const root = onVercel && (!configured || !isAbsolute(configured))
    ? join(tmpdir(), 'santacircle-uploads')
    : configured ?? 'uploads';
  return resolve(process.cwd(), root);
}

/** Resolve a stored relative path, refusing anything that escapes the upload root. */
export function safeUploadPath(rel: string): string {
  const root = uploadRoot();
  const abs = resolve(root, rel);
  if (!abs.startsWith(root + sep)) throw new Error('Path escapes upload root');
  return abs;
}

export const IMAGE_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export const maxUploadBytes = () => Number(process.env.MAX_UPLOAD_MB ?? 10) * 1024 * 1024;
