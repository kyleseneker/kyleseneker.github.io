export function explore() {
  const dialog = document.querySelector<HTMLDialogElement>('#explore')!;
  const input = dialog.querySelector<HTMLInputElement>('#lookup')!;
  const list = dialog.querySelector<HTMLElement>('.matches')!;
  const kinds = [...dialog.querySelectorAll<HTMLButtonElement>('[data-kind]')];
  let kind = 'All';
  const results = [...list.querySelectorAll<HTMLElement>('[data-search]')];
  const empty = document.getElementById('no-results')!;
  const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
  const index = results.map(link => ({
    link,
    title: normalize(link.querySelector('span')!.textContent!),
    terms: normalize([link.textContent, link.dataset.search, link.dataset.group].join(' ')),
  }));
  let matches: HTMLElement[] = [];
  function filter() {
    const query = normalize(input.value);
    const words = query.split(' ');
    function rank(title: string) {
      if (!query || title === query) return 0;
      if (title.startsWith(query)) return 1;
      if (title.endsWith(' ' + query)) return 2;
      if (words.every(word => title.includes(word))) return 3;
      return 4;
    }
    matches = index.filter(({ link, terms }) => {
      link.hidden = (!query && link.hasAttribute('data-detail')) ||
        (kind !== 'All' && kind !== link.dataset.group) || !words.every(word => terms.includes(word));
      return !link.hidden;
    }).map(item => ({ ...item, rank: rank(item.title) }))
      .sort((a, b) => a.rank - b.rank || (a.rank === 2 ? a.title.length - b.title.length : 0))
      .map(item => item.link);
    empty.before(...matches);
    empty.hidden = matches.length > 0;
    list.scrollTop = 0;
  }
  function choose(group: string) {
    kind = group;
    for (const button of kinds) button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
    filter();
  }
  for (const button of kinds) button.onclick = () => choose(button.dataset.kind!);
  input.oninput = filter;
  function show() {
    if (dialog.open) return;
    input.value = '';
    choose('All');
    dialog.showModal();
  }
  dialog.addEventListener('close', () => {
    if (!dialog.open && location.pathname === '/' && location.hash === '#explore') {
      const room = document.getElementById('office')?.dataset.room;
      history.replaceState(history.state, '', room === 'homelab' ? '/#homelab' : '/');
    }
  });
  document.addEventListener('click', event => {
    if ((event.target as Element).closest('[data-search-key]')) show();
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
    const link = (e.target as Element).closest<HTMLAnchorElement>('a');
    if (!link || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    dialog.close();
    const office = document.querySelector('main #office');
    if (office && link.dataset.open) {
      e.preventDefault();
      office.dispatchEvent(new CustomEvent('room:open', { detail: link.dataset.open }));
    }
  });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      matches[0]?.click();
    }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const items = [input,...matches];
    const current = items.indexOf(document.activeElement as HTMLElement);
    items[(Math.max(current,0) + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
  });
  document.getElementById('shuffle-room')!.onclick = () => {
    const toys = results.filter(item => item.hasAttribute('data-surprise'));
    toys[Math.floor(Math.random() * toys.length)].click();
  };
  window.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.repeat || e.altKey) return;
    if (e.key === '/' && e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable]')) return;
    const shortcut = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
    if (!shortcut && (e.key !== '/' || document.querySelector('dialog[open]'))) return;
    e.preventDefault();
    if (dialog.open) dialog.close();
    else show();
  });
}
