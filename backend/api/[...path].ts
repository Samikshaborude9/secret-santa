import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../src/nest-app-factory';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  appPromise ??= createApp();
  const app = await appPromise;
  app.getHttpAdapter().getInstance()(req, res);
}
