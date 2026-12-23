import sanitize from 'sanitize-html';

// Keep the website’s reading order and blurbs separate from the synced articles.
const previews = new Map<string, { title?: string; summary: string }>([
  ['the-information-void', {
    summary: 'The reorg makes sense on paper. I still need to find out who’s carrying the pager this weekend.',
  }],
  ['the-disconnect-point-architecting', {
    title: 'The Disconnect Point',
    summary: 'A second team just wrote the deployment tool your team finished three weeks ago.',
  }],
  ['the-accidental-product-manager-an', {
    title: 'The Accidental Product Manager',
    summary: 'I took a job managing engineers. Who put me in charge of the product roadmap?',
  }],
  ['your-team-is-your-companys-immune', {
    summary: 'We spent weeks upgrading the OS on every machine in production. Almost nobody noticed, which was the idea.',
  }],
  ['your-best-engineers-dont-ship-features', {
    summary: 'What goes in a promotion case when an engineer’s best work shows up in twelve other teams’ release notes?',
  }],
  ['the-kindness-paradox', {
    summary: 'I used to think I was sparing someone’s feelings when I softened feedback. Mostly I was sparing my own.',
  }],
  ['the-tyranny-of-the-open-door', {
    summary: 'There’s a version of that Slack message I’ll never see because I’m in the channel.',
  }],
  ['cpu-6', {
    summary: 'Perl kept finding syntax errors in files that matched their package checksums.',
  }],
  ['evolving-the-weekly-production-review', {
    summary: 'The engineers trying to understand an incident and the VP who needs an update probably need different meetings.',
  }],
  ['the-ems-playbook-for-changing-ships', {
    title: 'The EM’s Playbook for Changing Ships',
    summary: 'When I left HashiCorp for NVIDIA, I had to think about what my old team would need on my first day at the new job.',
  }],
]);

export function essayPreview(post: { slug: string; title: string; subtitle: string }) {
  const preview = previews.get(post.slug);
  return { shortTitle: preview?.title ?? post.title, summary: preview?.summary ?? post.subtitle };
}

export function nextEssay<T extends { slug: string }>(posts: T[], slug: string) {
  const order = [...previews.keys()];
  if (posts.length < 2) return;
  const sequence = [...posts].sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  const index = sequence.findIndex(post => post.slug === slug);
  return sequence[(index + 1) % sequence.length];
}

// Keep the writing and citations. The original post has the illustrations and subscription forms.
export function essayText(html: string) {
  const body = sanitize(html, {
    allowedTags: ['p', 'em', 'strong', 'a', 'h2', 'h3', 'h4', 'ol', 'ul', 'li', 'blockquote', 'hr', 'br', 'code', 'pre'],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['https', 'http'],
    allowProtocolRelative: false,
    nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'iframe', 'svg', 'form', 'figure', 'button'],
    transformTags: {
      div: (tagName, attribs) => ({
        tagName: attribs.class?.includes('subscription-widget') ? 'form' : tagName,
        attribs: {},
      }),
    },
  }).trim();
  return { body, minutes: readingMinutes(body) };
}

export function readingMinutes(body: string) {
  const words = body.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean);
  return Math.max(1, Math.round(words.length / 230));
}
