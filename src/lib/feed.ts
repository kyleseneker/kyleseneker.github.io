import { XMLParser } from 'fast-xml-parser';
import { profile } from '../data/profile.ts';
import { essayText } from './essay.ts';

export interface Article {
  slug: string;
  title: string;
  subtitle: string;
  date: string;
  body: string;
}

const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(text: unknown): string {
  return String(text ?? '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (match, name) => named[name] ?? match)
    .trim();
}

export function parseFeed(xml: string): Article[] {
  const channel = new XMLParser({ parseTagValue: false }).parse(xml, true).rss?.channel;
  const articles: Article[] = [];
  for (const item of [channel?.item].flat()) {
    if (typeof item?.link !== 'string') continue;
    const url = new URL(item.link, profile.links.substack);
    const slug = url.pathname.match(/^\/p\/([a-zA-Z0-9-]+)\/?$/)?.[1];
    if (!slug || url.origin !== profile.links.substack) continue;
    const title = decode(item.title);
    const date = new Date(item.pubDate);
    if (!title || !Number.isFinite(date.getTime())) throw new Error('Invalid metadata for ' + slug);
    const { body } = essayText(String(item['content:encoded'] ?? ''));
    articles.push({ slug, title, subtitle: decode(item.description), date: date.toISOString(), body });
  }
  if (!articles.length) throw new Error('The feed contained no essays');
  return articles;
}

export function mergeArticles(...sources: Article[][]) {
  const bySlug = new Map<string, Article>();
  for (const article of sources.flat()) {
    const { slug, title, date, body, subtitle } = article;
    if (!/^[a-zA-Z0-9-]+$/.test(slug) || typeof title !== 'string' || !title ||
        typeof subtitle !== 'string' || typeof body !== 'string' || !Number.isFinite(Date.parse(date))) {
      throw new Error('Invalid article in writing archive');
    }
    const previous = bySlug.get(slug);
    if (previous?.body && !body.replace(/<[^>]*>/g, '').trim()) continue;
    bySlug.set(slug, article);
  }
  return [...bySlug.values()].sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
}
