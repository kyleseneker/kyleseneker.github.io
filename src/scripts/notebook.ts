import { continueOnPage, remember, resumeNotebook, showBookmarks } from './reading';
import { countAction } from './traffic';

export function notebook() {
  const panel = document.querySelector<HTMLDialogElement>('#writing')!;
  const pages = panel.querySelector<HTMLElement>('.pages')!;
  const list = pages.querySelector<HTMLOListElement>('.posts')!;
  const essays = [...list.querySelectorAll<HTMLAnchorElement>('[data-essay]')];
  const reader = document.getElementById('reader')!;
  const contents = document.getElementById('contents')!;
  const title = document.getElementById('writing-title')!;
  const archive = document.querySelector<HTMLAnchorElement>('#archive')!;
  const publication = document.querySelector<HTMLAnchorElement>('#publication')!;
  const substack = publication.href;
  let listScroll = 0;
  let current = '';
  let request: AbortController | undefined;

  archive.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const article = reader.querySelector('article');
    if (article) continueOnPage(archive, remember(article, pages));
  });

  function progress() {
    const length = pages.scrollHeight - pages.clientHeight;
    const fraction = current && length > 0 ? Math.min(1, pages.scrollTop / length) : 0;
    panel.style.setProperty('--progress', fraction * 100 + '%');
  }
  function savePosition() {
    if (!panel.open) return;
    if (!current) listScroll = pages.scrollTop;
    const article = reader.querySelector('article');
    if (article) remember(article, pages);
  }
  pages.addEventListener('scroll', progress);
  panel.addEventListener('beforetoggle', savePosition);
  new ResizeObserver(progress).observe(pages);
  panel.addEventListener('close', () => {
    if (!panel.open) request?.abort();
  });

  return async (slug?: string, opening = false) => {
    request?.abort();
    const link = essays.find(a => a.dataset.essay === slug);
    const last = current;
    if (!opening) savePosition();
    current = link?.dataset.essay ?? '';
    list.hidden = title.hidden = !!link;
    contents.hidden = reader.hidden = !link;
    panel.setAttribute('aria-labelledby', link ? 'contents' : 'writing-title');
    archive.href = link ? `/writing/${current}/` : '/writing/';
    archive.textContent = link ? 'Full page →' : 'Writing archive →';
    publication.href = link?.dataset.original ?? substack;
    publication.hidden = !!link && !link.dataset.original;
    publication.querySelector('span')!.textContent = link?.dataset.original ? 'Original on Substack' : 'Substack';
    panel.scrollTop = 0;
    reader.replaceChildren();
    if (!link) {
      showBookmarks(list);
      pages.scrollTop = listScroll;
      essays.find(a => a.dataset.essay === last)?.focus();
      progress();
      return;
    }

    request = new AbortController();
    const { signal } = request;
    reader.textContent = 'Opening…';
    pages.focus({ preventScroll: true });
    progress();
    try {
      const response = await fetch(archive.href, { signal });
      if (!response.ok) throw new Error('Missing essay');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const article = doc.querySelector('article.essay');
      if (!article) throw new Error('Missing article');
      if (signal.aborted) return;
      article.querySelectorAll('a').forEach(a => {
        if (a.origin === location.origin) return;
        a.target = '_blank';
        a.rel = 'noopener';
      });
      const heading = article.querySelector('h1')!;
      heading.id = 'reading-title';
      heading.tabIndex = -1;
      reader.replaceChildren(article);
      countAction('notebook');
      const afterword = doc.querySelector('.afterword');
      const next = afterword?.querySelector<HTMLAnchorElement>('[data-essay]');
      if (afterword && next) {
        next.href = '#writing/' + next.dataset.essay;
        reader.append(afterword);
      }
      panel.setAttribute('aria-labelledby', 'reading-title');
      if (document.activeElement === pages) heading.focus({ preventScroll: true });
      resumeNotebook(current, pages);
      progress();
    } catch {
      if (!signal.aborted) reader.textContent = 'Couldn’t load this essay. Try opening the full page.';
    }
  };
}
