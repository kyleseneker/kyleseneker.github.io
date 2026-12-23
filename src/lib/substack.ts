import archive from '../data/writing.json';
import { profile } from '../data/profile';
import { essayPreview, essayText } from './essay';

export const substackPosts = archive.map(({ slug, title, subtitle, date, body }) => ({
  slug, title, subtitle,
  original: `${profile.links.substack}/p/${slug}`,
  date: new Date(date),
  ...essayPreview({ slug, title, subtitle }),
  ...essayText(body),
}));
