import { createApp } from './nest-app-factory';

async function bootstrap() {
  const app = await createApp();
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`🎅 Secret Santa API ready on http://localhost:${port}/api/v1`);
}
void bootstrap();
