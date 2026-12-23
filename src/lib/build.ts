import { execSync } from 'node:child_process';

function commit() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return undefined;
  }
}

const counter = process.env.GOATCOUNTER_CODE?.trim();
if (counter && !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(counter)) {
  throw new Error('GOATCOUNTER_CODE must be the site code only, without a URL or domain.');
}

export const build = {
  release: process.env.SITE_RELEASE || commit() || 'local',
  counter: import.meta.env.PROD && counter ? counter : undefined,
};
