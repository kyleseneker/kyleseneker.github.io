import type { windowSeat } from './window-seat';

const views = [
  { name: 'Catnap', caption: 'Let’s reschedule.', x: 805, y: 497, w: 250 },
  { name: 'Skyline', caption: 'Meet me under the clock.', x: 222, y: 179, w: 1100, outside: true },
  { name: 'Desk', caption: 'One more game?', x: 189, y: 241, w: 564 },
  { name: 'Dogs', caption: 'We heard a cheese wrapper.', x: 476, y: 513, w: 670 },
  { name: 'Window', caption: 'Saved you a seat.', x: 52, y: 0, w: 1568, outside: true },
];
const panorama = views.length - 1;

const key = 'kyle.postcard';
const date = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium' });
interface Postcard {
  day: string;
  light: string;
  sky?: string;
  index: number;
  message: string;
}

export function postcards(office: HTMLElement, picture: ReturnType<typeof windowSeat>['picture'], onSeal: () => void) {
  const card = document.querySelector<HTMLCanvasElement>('#print')!;
  const ctx = card.getContext('2d')!;
  const save = document.querySelector<HTMLButtonElement>('#save-shot')!;
  const form = document.querySelector<HTMLFormElement>('#seal')!;
  const error = document.getElementById('shot-error')!;
  const seal = form.querySelector('button')!;
  const capsule = document.querySelector<HTMLDetailsElement>('#capsule')!;
  const delivery = document.getElementById('delivery')!;
  const collect = document.getElementById('collect')!;
  const discard = document.getElementById('discard')!;
  const spot = document.querySelector<HTMLButtonElement>('[data-object="camera"]')!;
  const cameraLabel = spot.getAttribute('aria-label')!;
  let index = 0;
  let pending: Postcard | undefined;
  let frame: Postcard;

  function checkMail() {
    try {
      const item = JSON.parse(localStorage.getItem(key) ?? 'null');
      pending = item && Number.isInteger(item.index) && views[item.index] &&
        ['day','dusk','night'].includes(item.light) && typeof item.day === 'string' &&
        typeof item.message === 'string' ? item : undefined;
    } catch {
      pending = undefined;
    }
    const ready = !!pending && pending.day !== date.format(new Date());
    spot.classList.toggle('mail', ready);
    const label = ready ? 'Mail from you' : cameraLabel;
    spot.querySelector('.tooltip')!.textContent = label;
    spot.setAttribute('aria-label', label);
    form.hidden = !!pending;
    collect.hidden = !ready;
    discard.hidden = true;
    delivery.textContent = ready ? 'Your postcard is here.' : pending ? 'Sealed until midnight in Kansas City. Come back in this browser to open it.' : '';
  }

  async function image(shot: Postcard) {
    const view = views[shot.index];
    if (view.outside) return picture(shot.light, shot.sky ?? 'clear');
    const scene = document.querySelector<HTMLImageElement>('#den')!;
    await scene.decode();
    return scene;
  }

  async function shoot(saved?: Postcard) {
    if (pending && !saved && !discard.hidden) checkMail();
    const shot = saved ?? { day: date.format(new Date()), index, light: office.dataset.light!, sky: office.dataset.weather, message: '' };
    frame = shot;
    error.hidden = true;
    save.disabled = seal.disabled = true;
    const { name, caption, x, y, w } = views[shot.index];
    document.getElementById('shot-name')!.textContent = name;
    const scene = await image(shot).catch(() => undefined);
    await Promise.allSettled([document.fonts.load('54px Kalam'), document.fonts.load('28px "IBM Plex Mono"')]);
    if (frame !== shot) return;
    if (!scene) {
      ctx.clearRect(0, 0, card.width, card.height);
      error.hidden = false;
      error.textContent = 'That picture didn’t load. Try the next one.';
      return;
    }
    ctx.fillStyle = '#f2f7ff';
    ctx.fillRect(0, 0, 1080, 810);
    ctx.drawImage(scene, x, y, w, w * .6, 40, 40, 1000, 600);
    ctx.fillStyle = '#0d1833';
    ctx.font = '54px Kalam';
    const line = shot.message || (shot.index === panorama && shot.sky === 'fireworks' ? 'All lit up for you' : caption);
    ctx.fillText(line, 55, 744, 675);
    card.setAttribute('aria-label', `${name} postcard, ${line}${/[.!?…]$/.test(line) ? '' : '.'} Kansas City, ${shot.day}.`);
    ctx.textAlign = 'right';
    ctx.font = '28px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#195b87';
    ctx.fillText('KANSAS CITY, MO', 1025, 710);
    ctx.fillText(shot.day, 1025, 750);
    ctx.textAlign = 'left';
    save.disabled = seal.disabled = false;
  }

  form.onsubmit = e => {
    e.preventDefault();
    const message = String(new FormData(form).get('message')).trim();
    if (!message || seal.disabled) return;
    try {
      localStorage.setItem(key, JSON.stringify({ ...frame, day: date.format(new Date()), message }));
      onSeal();
      form.reset();
      checkMail();
    } catch {
      delivery.textContent = 'Browser storage is unavailable. You can still save a PNG.';
    }
  };
  collect.onclick = () => {
    if (!pending) return;
    index = pending.index;
    shoot(pending);
    collect.hidden = true;
    discard.hidden = false;
    delivery.textContent = 'Save your postcard as a PNG to keep it.';
  };
  discard.onclick = () => {
    localStorage.removeItem(key);
    checkMail();
    shoot();
  };
  document.getElementById('shot-prev')!.onclick = () => { index = (index + views.length - 1) % views.length; shoot(); };
  document.getElementById('shot-next')!.onclick = () => { index = (index + 1) % views.length; shoot(); };
  save.onclick = () => {
    const link = document.createElement('a');
    link.download = `kc-${views[index].name.toLowerCase()}.png`;
    link.href = card.toDataURL();
    link.click();
  };
  checkMail();
  function refreshMail() {
    if (!capsule.closest('dialog')?.open) checkMail();
  }
  window.addEventListener('focus', refreshMail);
  window.addEventListener('storage', event => { if (event.key === key) refreshMail(); });
  document.addEventListener('astro:after-swap', refreshMail);
  window.setInterval(() => {
    if (pending && !spot.classList.contains('mail') && pending.day !== date.format(new Date())) refreshMail();
  }, 60_000);
  return (from?: string) => {
    checkMail();
    capsule.open = !collect.hidden || from === 'notes';
    if (from === 'window') index = panorama;
    shoot();
  };
}
