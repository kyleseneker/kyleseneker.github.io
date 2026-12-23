import { explore } from './explore';
import { music } from './radio';
import { scratchCat } from './stickers';
import { remember, showBookmarks } from './reading';
import { countVisits } from './traffic';

explore();
countVisits();

// Keep the office state on other pages after the first visit.
document.addEventListener('astro:before-swap', event => {
  const next = (event as Event & { newDocument: Document }).newDocument;
  const essay = document.querySelector<HTMLElement>('main .reading .essay');
  if (essay) remember(essay);
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  const office = document.getElementById('office');
  if (!office || next.getElementById('office')) return;
  const shelf = next.createElement('div');
  shelf.hidden = true;
  shelf.append(office.cloneNode(false));
  next.body.append(shelf);
});

const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit',
});
function time() {
  const now = new Date();
  const text = clock.format(now);
  for (const label of document.querySelectorAll<HTMLTimeElement>('[data-kc-time]')) {
    label.dateTime = now.toISOString();
    label.textContent = text;
  }
}
function updatePage() {
  time();
  music.show();
  const cat = document.querySelector<HTMLButtonElement>('[data-cat]');
  if (cat) {
    let timer: number;
    cat.onclick = () => {
      const earned = scratchCat();
      const home = cat.parentElement!;
      if (earned) home.querySelector<HTMLElement>('[data-prize]')!.hidden = false;
      home.querySelector('[role="status"]')!.textContent = earned ? 'Check your sticker book.' : 'Prrrrp.';
      cat.classList.add('happy');
      clearTimeout(timer);
      timer = window.setTimeout(() => cat.classList.remove('happy'), 1100);
    };
  }
  const bar = document.querySelector<HTMLElement>('.room-bar');
  if (!bar) return;
  const list = document.querySelector('main .posts');
  if (list) showBookmarks(list);
  const room = document.getElementById('office');
  const lab = room?.dataset.room === 'homelab';
  const back = bar.querySelector<HTMLAnchorElement>('[data-return]')!;
  back.href = lab ? '/#homelab' : '/';
  back.querySelector('span')!.textContent = lab ? 'Homelab' : 'Office';
  bar.dataset.room = lab ? 'homelab' : 'studio';
  if (!('showPopover' in HTMLElement.prototype)) {
    bar.querySelector<HTMLButtonElement>('.tuner')!.onclick = () => { location.href = '/#radio'; };
  }
  const top = bar.querySelector<HTMLButtonElement>('[data-top]');
  if (top) top.onclick = () => {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    document.querySelector<HTMLElement>('main')!.focus({ preventScroll: true });
  };
}
window.setInterval(time, 15000);
document.addEventListener('astro:after-swap', () => {
  if (!document.querySelector('dialog[open]') && !location.hash) {
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
  }
  updatePage();
});
updatePage();
