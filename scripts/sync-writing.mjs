import { existsSync } from 'node:fs';
import { appendFile, readFile, rename, writeFile } from 'node:fs/promises';
import { profile } from '../src/data/profile.ts';
import { mergeArticles, parseFeed } from '../src/lib/feed.ts';

const read = async path => JSON.parse(await readFile(path, 'utf8'));

export async function syncWriting({ file, cache, summary, request = fetch }) {
  let articles = mergeArticles(await read(file));
  if (cache && existsSync(cache)) {
    try {
      articles = mergeArticles(articles, await read(cache));
    } catch {
      console.warn('::warning::Writing cache is unreadable. Using the repository snapshot.');
    }
  }

  let status = 'Refreshed from Substack';
  try {
    const response = await request(profile.links.substack + '/feed', { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Substack returned HTTP ' + response.status);
    articles = mergeArticles(articles, parseFeed(await response.text()));
  } catch (error) {
    if (!articles.length) throw error;
    status = 'Using the saved archive. New posts may be missing';
    console.warn('::warning::Substack refresh failed. ' + status + '.');
    console.warn(error.message);
  }
  const json = JSON.stringify(articles, null, 2) + '\n';
  await writeFile(file + '.tmp', json);
  await rename(file + '.tmp', file);
  if (cache) await writeFile(cache, json);
  const message = `Writing · ${articles.length} posts · ${status}.\n`;
  console.log(message.trim());
  if (summary) await appendFile(summary, message);
}

if (import.meta.main) {
  await syncWriting({
    file: 'src/data/writing.json',
    cache: process.env.WRITING_CACHE,
    summary: process.env.GITHUB_STEP_SUMMARY,
  });
}
