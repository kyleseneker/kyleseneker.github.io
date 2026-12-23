import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { promisify } from 'node:util';
import { findChrome } from './chrome.mjs';

const root = resolve('dist');
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf',
};

export async function serveBuild() {
  const server = createServer(async (req, res) => {
    try {
      const file = join(root, normalize(decodeURIComponent(new URL(req.url, 'http://local').pathname)));
      const source = (await stat(file)).isDirectory() ? join(file, 'index.html') : file;
      const contents = await readFile(source);
      res.writeHead(200, { 'Content-Type': types[extname(source)] ?? 'application/octet-stream' });
      res.end(contents);
    } catch {
      res.writeHead(404).end();
    }
  });

  await new Promise((ready, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', ready);
  });
  return server;
}

export async function render(path, filename, flags) {
  const output = join(root, filename);
  const page = join(root, path, 'index.html');
  if (!existsSync(page)) throw new Error(`Missing page ${page}`);

  const server = await serveBuild();
  const profile = mkdtempSync(join(tmpdir(), 'site-preview-'));
  try {
    await promisify(execFile)(findChrome(), [
      '--headless',
      '--disable-gpu',
      '--no-first-run',
      `--user-data-dir=${profile}`,
      '--virtual-time-budget=3000',
      ...flags(output),
      `http://127.0.0.1:${server.address().port}${path}`,
    ]);
  } finally {
    server.close();
    rmSync(profile, { recursive: true, force: true });
  }

  if (!existsSync(output)) throw new Error(`Chrome did not write dist/${filename}`);
  console.log(`wrote dist/${filename}`);
}
