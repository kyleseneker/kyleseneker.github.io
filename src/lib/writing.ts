import type { MarkdownInstance } from 'astro';
import { substackPosts } from './substack';
import { essayPreview, readingMinutes } from './essay';
import { profile } from '../data/profile';

type LocalEssay = MarkdownInstance<{ title: string; subtitle: string; date: string }>;
const files = import.meta.glob<LocalEssay>('../writing/*.md', { eager: true });
const local = await Promise.all(Object.entries(files).map(async ([path, file]) => {
  const slug = path.slice(path.lastIndexOf('/') + 1, -3);
  const { title, subtitle, date } = file.frontmatter;
  if (substackPosts.some(post => post.slug === slug)) throw new Error(`Duplicate essay slug: ${slug}`);
  const body = await file.compiledContent();
  return {
    slug, title, subtitle, body, original: undefined, minutes: readingMinutes(body),
    date: new Date(date + 'T12:00:00Z'),
    ...essayPreview({ slug, title, subtitle }),
  };
}));

export const posts = [...local, ...substackPosts]
  .map(post => ({
    ...post,
    href: post.original && !post.body ? post.original : `/writing/${post.slug}/`,
  }))
  .sort((a, b) => b.date.getTime() - a.date.getTime());
export type Post = typeof posts[number];

export function essayLink(slug: string) {
  return posts.find(post => post.slug === slug)?.href ?? `${profile.links.substack}/p/${slug}`;
}
