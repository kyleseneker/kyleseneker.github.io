import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const page = resolve('dist/resume/index.html');

if (!existsSync(page)) {
  console.log('no resume page, skipping dist/resume.pdf');
  process.exit(0);
}

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));

if (!chrome) {
  throw new Error('Chrome not found, set CHROME_PATH');
}

const profileDir = mkdtempSync(join(tmpdir(), 'resume-pdf-'));
const output = resolve('dist/resume.pdf');

try {
  execFileSync(chrome, [
    '--headless',
    '--disable-gpu',
    '--no-first-run',
    '--no-pdf-header-footer',
    `--user-data-dir=${profileDir}`,
    `--print-to-pdf=${output}`,
    pathToFileURL(page).href,
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
} finally {
  rmSync(profileDir, { recursive: true, force: true });
}

if (!existsSync(output)) {
  throw new Error('Chrome did not write dist/resume.pdf');
}
console.log('wrote dist/resume.pdf');
