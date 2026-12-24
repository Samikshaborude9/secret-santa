import { createHash, randomBytes } from 'crypto';

export const randomToken = (bytes = 24) => randomBytes(bytes).toString('base64url');
export const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
