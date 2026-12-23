// Match paragraphs across layouts. Keep a precise offset for the same notebook width.
type Place = { index: number; width?: number; scroll?: number };
const places = new Map<string, Place>();

export function remember(article: HTMLElement, pages?: HTMLElement) {
  const slug = article.dataset.slug!;
  const area = pages?.getBoundingClientRect();
  const top = area?.top ?? 32;
  const bottom = area?.bottom ?? document.querySelector('.room-bar')!.getBoundingClientRect().top;
  const blocks = [...article.querySelectorAll<HTMLElement>('.prose > *')];
  const index = blocks.length && blocks[0].getBoundingClientRect().top < top
    ? blocks.findIndex(el => el.getBoundingClientRect().bottom > top) : -1;
  if (index < 0 || blocks.at(-1)!.getBoundingClientRect().bottom <= bottom) {
    places.delete(slug);
  } else if (pages) {
    places.set(slug, { index, width: pages.clientWidth, scroll: pages.scrollTop });
  } else if (places.get(slug)?.index !== index) {
    places.set(slug, { index });
  }
  return index;
}

export function resumeNotebook(slug: string, pages: HTMLElement) {
  const place = places.get(slug);
  if (!place) pages.scrollTop = 0;
  else if (place.width === pages.clientWidth) pages.scrollTop = place.scroll!;
  else {
    const paragraph = pages.querySelectorAll('.prose > *')[place.index];
    if (paragraph) pages.scrollTop += paragraph.getBoundingClientRect().top - pages.getBoundingClientRect().top;
  }
}

export function continueOnPage(link: HTMLAnchorElement, index: number) {
  if (index < 0) return;
  const destination = link.pathname;
  document.addEventListener('astro:after-swap', () => {
    if (location.pathname !== destination) return;
    const paragraph = document.querySelectorAll<HTMLElement>('main .essay .prose > *')[index];
    if (paragraph) {
      window.scrollBy(0, paragraph.getBoundingClientRect().top - 32);
      paragraph.tabIndex = -1;
      paragraph.focus({ preventScroll: true });
    }
  }, { once: true });
}

export function showBookmarks(list: Element) {
  for (const link of list.querySelectorAll<HTMLAnchorElement>('a[data-essay]')) {
    const place = places.get(link.dataset.essay!);
    link.querySelector<HTMLElement>('.continue')!.hidden = !place;
    if (link.hash) continue;
    link.onclick = event => {
      if (place && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) continueOnPage(link, place.index);
    };
  }
}
