import { existsSync, statSync } from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}
if (!process.env.RAYON_NUM_THREADS) {
  process.env.RAYON_NUM_THREADS = '1';
}
if (!process.env.UV_THREADPOOL_SIZE) {
  process.env.UV_THREADPOOL_SIZE = '1';
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bundlePath = path.join(__dirname, 'server.bundle.mjs');
const tsEntryPath = path.join(__dirname, 'server.ts');

async function startEntry() {
  const shouldBuildBundle =
    existsSync(tsEntryPath) &&
    (!existsSync(bundlePath) ||
      statSync(tsEntryPath).mtimeMs > statSync(bundlePath).mtimeMs);

  if (shouldBuildBundle) {
    try {
      const esbuild = await import('esbuild');
      await esbuild.build({
        entryPoints: [tsEntryPath],
        bundle: true,
        platform: 'node',
        format: 'esm',
        packages: 'external',
        outfile: bundlePath,
      });
    } catch {
      // Fall back to direct TS / tsx execution below
    }
  }

  if (existsSync(bundlePath)) {
    await import(pathToFileURL(bundlePath).href);
    return;
  }

  try {
    await import(pathToFileURL(tsEntryPath).href);
  } catch {
    const { register } = await import('tsx/esm/api');
    register();
    await import(pathToFileURL(tsEntryPath).href);
  }
}

startEntry().catch((err) => {
  console.error('Failed to start server entry:', err);
  process.exit(1);
});
