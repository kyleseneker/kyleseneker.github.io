import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { syncWriting } from './sync-writing.mjs';
import { essayPreview, essayText, nextEssay } from '../src/lib/essay.ts';
import { mergeArticles, parseFeed } from '../src/lib/feed.ts';
import archive from '../src/data/writing.json' with { type: 'json' };

const feed = body => `<rss xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><item>
  <title>Revised &amp; updated</title><link>https://kseneker.substack.com/p/the-kindness-paradox</link>
  <pubDate>Wed, 14 Jan 2026 16:23:10 GMT</pubDate>
  <content:encoded><![CDATA[${body}]]></content:encoded>
</item></channel></rss>`;

test('revisions keep every permalink even when the feed rolls over', () => {
  const changes = parseFeed(feed('<p>Updated</p><script>track()</script>'));
  const posts = mergeArticles(archive, changes);
  assert.deepEqual(posts.map(p => p.slug), archive.map(p => p.slug));
  const revision = posts.find(p => p.slug === 'the-kindness-paradox');
  assert.equal(revision.title, 'Revised & updated');
  assert.equal(revision.body, '<p>Updated</p>');
  assert.deepEqual(mergeArticles(posts, parseFeed(feed(''))), posts);
  assert.equal(mergeArticles(posts, [{...revision, slug:'new-essay'}]).length, posts.length + 1);
});

test('a Substack 403 keeps cached and checked-in essays and warns the deployer', async t => {
  const warning = t.mock.method(console, 'warn', () => {});
  t.mock.method(console, 'log', () => {});
  const root = await mkdtemp(join(tmpdir(), 'writing-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'writing.json');
  const cache = join(root, 'cache.json');
  const summary = join(root, 'summary');
  const request = async () => new Response(null, { status: 403 });
  await writeFile(file, JSON.stringify(archive.slice(1)));
  await writeFile(cache, JSON.stringify(archive.slice(0, 1)));
  await syncWriting({ file, cache, summary, request });
  assert.match(warning.mock.calls[0].arguments[0], /^::warning::Substack/);
  for (const path of [file, cache]) assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), archive);
  assert.match(await readFile(summary, 'utf8'), /saved archive/);
  await writeFile(file, '[]');
  await assert.rejects(syncWriting({ file, request }), /HTTP 403/);
});

test('a broken, empty or foreign feed cannot replace the archive', () => {
  for (const xml of ['<rss>', '<rss/>', feed('').replace('2026', 'bad'), feed('').replace('kseneker.', 'elsewhere.')]) {
    assert.throws(() => parseFeed(xml));
  }
  assert.ok(archive.length >= 9);
  assert.ok(archive.every(post => post.title && post.body && Number.isFinite(Date.parse(post.date))));
});

test('the notebook keeps prose, headings, lists and citations', () => {
  const html = '<h3>Questions</h3><ul><li><p>Read <a href="https://example.com/">this</a> <em>first</em>.</p></li></ul>';
  assert.equal(essayText(html).body, html);
});

test('the notebook drops feed widgets, images, active content and unsafe links', () => {
  const html = `<div class="captioned-image-container"><figure><img src="cover.png"></figure></div>
    <p onclick="track()">Before</p>
    <div class="subscription-widget-wrap-editor"><p>Subscribe</p><form><input></form></div>
    <script>track()</script><style>p {display:none}</style><iframe src="embed"></iframe>
    <a href="javascript:track()">link</a>
    <p>After</p>`;
  assert.equal(essayText(html).body.replace(/\s+/g, ''), '<p>Before</p><a>link</a><p>After</p>');
});

test('reading time counts the text the visitor can read', () => {
  const { minutes } = essayText(`<p>${'word '.repeat(460)}</p><figure>${'hidden '.repeat(460)}</figure>`);
  assert.equal(minutes, 2);
  assert.equal(essayText('').body, '');
});

test('the site can introduce an essay without changing its published title or subtitle', () => {
  const post = archive.find(p => p.slug === 'the-disconnect-point-architecting');
  const preview = essayPreview(post);
  assert.ok(post.title.startsWith(preview.shortTitle));
  assert.notEqual(preview.shortTitle, post.title);
  assert.notEqual(preview.summary, post.subtitle);
  assert.deepEqual(essayPreview({ slug: 'new', title: 'New essay', subtitle: 'From the feed' }),
    { shortTitle: 'New essay', summary: 'From the feed' });
});

test('the reading order connects related essays and includes new posts and gaps', () => {
  const next = nextEssay(archive, 'your-team-is-your-companys-immune');
  assert.equal(next.slug, 'your-best-engineers-dont-ship-features');
  assert.match(essayPreview(next).summary, /promotion case/);
  assert.equal(nextEssay([next], next.slug), undefined);
  const posts = [{slug:'new'}, {slug:'also-new'}, ...archive.slice(1)];
  let current = posts[0];
  const visited = new Set();
  for (const _ of posts) {
    visited.add(current.slug);
    current = nextEssay(posts, current.slug);
  }
  assert.equal(visited.size, posts.length);
  assert.equal(current, posts[0]);
});
