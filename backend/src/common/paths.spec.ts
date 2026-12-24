import { tmpdir } from 'os';
import { resolve } from 'path';
import { uploadRoot } from './paths';

describe('uploadRoot', () => {
  const originalUploadDir = process.env.UPLOAD_DIR;
  const originalVercel = process.env.VERCEL;
  const originalVercelEnv = process.env.VERCEL_ENV;

  afterEach(() => {
    if (originalUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = originalUploadDir;
    if (originalVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = originalVercel;
    if (originalVercelEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = originalVercelEnv;
  });

  it('uses temporary storage on Vercel when UPLOAD_DIR is relative', () => {
    process.env.VERCEL = '1';
    process.env.UPLOAD_DIR = 'uploads';

    expect(uploadRoot()).toBe(resolve(tmpdir(), 'santacircle-uploads'));
  });
});
