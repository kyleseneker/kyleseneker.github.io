import { existsSync } from 'node:fs';

export function findChrome() {
  const chrome = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((path) => path && existsSync(path));
  if (!chrome) throw new Error('Chrome not found, set CHROME_PATH');
  return chrome;
}
