import { XMLParser } from 'fast-xml-parser';
import { profile } from '../data/profile';

export interface Post {
  title: string;
  subtitle: string;
  url: string;
  date: Date;
}

const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(text: unknown): string {
  return String(text ?? '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (match, name) => named[name] ?? match)
    .trim();
}

let posts: Promise<Post[]> | undefined;

export function getPosts(): Promise<Post[]> {
  posts ??= fetchPosts();
  return posts;
}

async function fetchPosts(): Promise<Post[]> {
  const res = await fetch(`${profile.links.substack}/feed`);
  if (!res.ok) throw new Error(`Substack feed returned HTTP ${res.status}`);
  const items = new XMLParser().parse(await res.text()).rss?.channel?.item ?? [];
  return [items]
    .flat()
    .map((item) => ({
      title: decode(item.title),
      subtitle: decode(item.description),
      url: String(item.link),
      date: new Date(item.pubDate),
    }))
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}
