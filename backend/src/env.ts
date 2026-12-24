// Must be the first import in main.ts so process.env is populated before any decorator reads it.
import { join } from 'path';

try {
  process.loadEnvFile(join(process.cwd(), '.env'));
} catch {
  /* no .env file: rely on real environment variables (production) */
}
