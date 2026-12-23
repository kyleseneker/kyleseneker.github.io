type Badge = 'power' | 'cat' | 'dogs' | 'stars' | 'dusk' | 'mail' | 'music' | 'pixel' | 'city';

// The tuxedo cat follows you to the notebook and laptop.
let scratches = 0;
let rewardCat: (() => void) | undefined;
export function scratchCat() {
  if (++scratches !== 3) return false;
  rewardCat?.();
  return true;
}

export function stickerBook() {
  const key = 'kyle.stickers';
  const options = [...document.querySelectorAll<HTMLButtonElement>('[data-sticker]')];
  const decal = document.querySelector<HTMLButtonElement>('#decal')!;
  const peel = document.querySelector<HTMLButtonElement>('#peel')!;
  const clue = document.getElementById('clue')!;
  const notice = document.getElementById('discovery')!;
  const reward = document.getElementById('showtime')!;
  const earned = new Set<string>();
  let selected = '';
  let waiting = false;
  let timer: number;
  try {
    const book = JSON.parse(localStorage.getItem(key) ?? 'null');
    options.forEach(b => {
      const name = b.dataset.sticker!;
      if (book?.earned?.includes(name)) earned.add(name);
    });
    if (earned.has(book?.selected)) selected = book.selected;
  } catch { /* Session only. */ }

  function render(save = true) {
    for (const b of options) {
      const name = b.dataset.sticker!;
      const locked = !earned.has(name);
      b.classList.toggle('locked',locked);
      b.setAttribute('aria-pressed',String(selected === name));
      b.setAttribute('aria-label',b.textContent!.trim() + (locked ? ', get a clue' : ', stick on desk'));
    }
    document.getElementById('sticker-count')!.textContent = `${earned.size} of ${options.length} found`;
    reward.hidden = earned.size !== options.length;
    document.querySelector<HTMLElement>('[data-sky="fireworks"]')!.hidden = reward.hidden;
    decal.hidden = !selected;
    peel.hidden = !selected;
    decal.querySelector('use')!.setAttribute('href','#decal-' + selected);
    if (save) {
      try { localStorage.setItem(key,JSON.stringify({ earned:[...earned], selected })); } catch { /* Session only. */ }
    }
  }
  options.forEach(b => b.onclick = () => {
    const name = b.dataset.sticker!;
    if (!earned.has(name)) {
      clue.textContent = b.dataset.clue!;
      return;
    }
    selected = name;
    clue.textContent = '“' + b.textContent!.trim() + '” is on the desk.';
    render();
  });
  peel.onclick = () => {
    selected = '';
    clue.textContent = 'Back in the book.';
    render();
  };
  render(false);
  if (!reward.hidden) clue.textContent = 'You found all nine. Pick one for the desk.';

  function announce() {
    if (!waiting || document.querySelector('dialog[open]')) return;
    waiting = false;
    notice.hidden = false;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!notice.matches(':focus-visible,:hover')) notice.hidden = true;
    }, 4400);
  }
  notice.onblur = notice.onmouseleave = () => { notice.hidden = true; };
  document.addEventListener('close', announce, true);
  document.getElementById('stickers')!.addEventListener('toggle', () => {
    notice.hidden = true;
    waiting = false;
  });

  rewardCat = () => found('cat');
  if (scratches >= 3) rewardCat();
  return found;

  function found(id: Badge) {
    if (earned.has(id)) return;
    earned.add(id);
    if (earned.size === 1) {
      selected = id;
      decal.classList.add('just-found');
    }
    const label = options.find(b => b.dataset.sticker === id)!.textContent!.trim();
    clue.textContent = 'You found ' + label + '! Pick a sticker for the desk.';
    render();
    notice.querySelector('use')!.setAttribute('href','#decal-' + id);
    notice.querySelector('span')!.textContent = reward.hidden ? 'New sticker · ' + label : 'You unlocked fireworks!';
    waiting = true;
    announce();
  };
}
