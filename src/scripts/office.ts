import { navigate } from 'astro:transitions/client';
import { toys } from './toys';
import { labExtras } from './lab-extras';
import { monitor, petNames, slope } from '../data/room';
import { rackControls } from './rack';
import { movieNight } from './film';
import { terminal } from './terminal';
import { outside } from './outside';
import { music } from './radio';
import { countAction } from './traffic';
import { pixelPad } from './pixel-pad';
import { postcards } from './postcards';
import { windowSeat } from './window-seat';
import { records } from './records';
import { stickerBook, scratchCat } from './stickers';
import { powerLines } from './power-lines';
import { notebook } from './notebook';
import { notes } from './notes';
import { goodbye } from './goodbye';
import { oscilloscope } from './scope';
import { decode, parseSeat } from './share';
import { houseRules } from './house-rules';
import { pennants } from './pennants';
import { printer } from './printer';
import { shelf, paintBookmark } from '../data/shelf';

const office = document.getElementById('office')!;
const read = notebook();
const deskNotes = notes(office.querySelector<HTMLDialogElement>('#notes')!);
const benchNotes = notes(office.querySelector<HTMLDialogElement>('#bench-notes')!);
const found = stickerBook();
const cinema = movieNight();
music.connect(office, () => found('music'));
const view = windowSeat(office, () => found('stars'), music.soundtrack);
const camera = postcards(office, view.picture, () => found('mail'));
const wires = powerLines(() => found('city'));
const editRecord = records(music);
const expand = document.getElementById('expand')!;
let reaction = office.querySelector<HTMLElement>('.reaction')!;
const rooms = document.querySelectorAll<HTMLButtonElement>('[data-go]');
const computer = document.querySelector<HTMLDialogElement>('#computer')!;
const returnButton = document.createElement('button');
returnButton.className = 'panel-return';
const saver = document.getElementById('saver')!;
const nap = document.getElementById('nap')!;
let hide: number;
function say(message: string, x = 47, y = 35, speaker?: string) {
  if (document.querySelector('dialog[open]')) return;
  clearTimeout(hide);
  office.classList.remove('purring');
  reaction.style.left = x + '%';
  reaction.style.bottom = y + '%';
  if (speaker) {
    const name = document.createElement('strong');
    name.textContent = speaker;
    reaction.replaceChildren(name, message);
  } else reaction.textContent = message;
  reaction.classList.add('visible');
  hide = window.setTimeout(() => {
    reaction.classList.remove('visible');
    office.classList.remove('purring');
  }, 2750);
}

function roomURL() {
  return location.pathname + location.search + (office.dataset.room === 'homelab' ? '#homelab' : '');
}
function switchRoom(name: 'studio' | 'homelab', navigate = false) {
  close();
  returnButton.remove();
  reaction.classList.remove('visible');
  office.classList.remove('purring');
  if (name === 'studio') extras.leave();
  const focusRoom = document.activeElement?.closest(name === 'homelab' ? '.studio-only' : '.lab-only');
  office.dataset.room = name;
  if (name === 'homelab') countAction('homelab');
  if (navigate && location.pathname + location.search + location.hash !== roomURL()) history.pushState(history.state, '', roomURL());
  if (focusRoom) {
    document.querySelector<HTMLButtonElement>(`[data-go="${name}"]`)!.focus({ preventScroll: true });
  }
  rooms.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.go === name)));
  reaction = document.querySelector<HTMLElement>(name === 'homelab' ? '.lab-only .reaction' : '.studio-only .reaction')!;
}
rooms.forEach(b => b.onclick = () => switchRoom(b.dataset.go === 'studio' ? 'studio' : 'homelab', true));
document.getElementById('skip-room')!.onclick = () => office.querySelector<HTMLButtonElement>('.controls [data-play]')!.focus();
for (const scene of office.querySelectorAll<HTMLElement>('.scene')) {
  const spots = [...scene.querySelectorAll<HTMLButtonElement>('.spot')];
  scene.setAttribute('aria-describedby', 'room-keys');
  for (const spot of spots) {
    spot.tabIndex = spot === spots[0] ? 0 : -1;
    spot.addEventListener('focus', () => {
      const entry = spot.id === 'decal' ? spots[0] : spot;
      for (const item of spots) item.tabIndex = item === entry ? 0 : -1;
    });
    spot.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const visible = spots.filter(item => !item.hidden);
      const current = visible.indexOf(spot);
      const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: visible.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      visible[(next + visible.length) % visible.length].focus();
    });
  }
}
function clearRoute(panel: HTMLDialogElement, dismiss = false) {
  if (location.hash.split('/')[0] !== '#' + panel.id) return;
  const { roomParent, ...state } = history.state ?? {};
  if (dismiss && roomParent === roomURL()) history.back();
  else history.replaceState(state, '', roomURL());
}
function close() {
  const panel = office.querySelector<HTMLDialogElement>('dialog[open]');
  if (!panel) return;
  clearRoute(panel);
  panel.close();
}
function projectFolder(repo?: string) {
  const panel = document.getElementById('projects')!;
  const sheets = [...panel.querySelectorAll<HTMLElement>('[data-project]')];
  const project = sheets.find(sheet => sheet.dataset.project === repo);
  const last = sheets.find(sheet => !sheet.hidden);
  for (const sheet of sheets) sheet.hidden = sheet !== project;
  document.getElementById('folder')!.hidden = !!project;
  const back = document.getElementById('back-folder')!;
  back.hidden = !project;
  panel.setAttribute('aria-labelledby', project ? 'name-' + repo : 'projects-title');
  panel.scrollTop = 0;
  if (project) (panel.querySelector<HTMLButtonElement>('[data-from$=notes]') ?? back).focus();
  else if (last) panel.querySelector<HTMLAnchorElement>(`[href="#projects/${last.dataset.project}"]`)?.focus();
}
function open(id: string, data?: string, source?: HTMLElement) {
  if (id === 'about') {
    void navigate('/about/', { history: location.hash === '#about' ? 'replace' : 'push' });
    return;
  }
  if (id === 'explore') {
    close();
    office.querySelector<HTMLButtonElement>('[data-search-key]')!.click();
    return;
  }
  if (id === 'studio' || id === 'homelab') return switchRoom(id, true);
  const panel = document.getElementById(id);
  if (id === 'records' && panel?.hasAttribute('open') && data) editRecord(decode(data));
  if (!(panel instanceof HTMLDialogElement) || !office.contains(panel)) return;
  if (id === 'notes') deskNotes(data);
  if (id === 'bench-notes') benchNotes(data);
  if (id === 'printer' || id === 'ms01') {
    const key = id === 'printer' ? 'design' : 'component';
    const options = panel.querySelectorAll<HTMLButtonElement>(`[data-${key}]`);
    if (data) [...options].find(button => button.dataset[key] === data)?.click();
  }
  if (id === 'rules') editRules(data);
  if (id === 'gameday') flags.open();
  if (id === 'shelf' && data) readBook(data);
  if (panel.open) {
    if (id === 'writing') read(data);
    if (id === 'projects') projectFolder(data);
    return;
  }
  // A panel resumed with browser Back still owns its original return button.
  if (!panel.contains(returnButton)) returnButton.remove();
  const previous = document.querySelector('dialog[open]')?.id;
  // A linked dialog owns one history entry, including any panels opened from it.
  if (previous && location.hash.split('/')[0] === '#' + previous) {
    history.replaceState(history.state, '', '#' + id + (data ? '/' + data : ''));
  }
  const lab = ['lab','ms01','scope','lights','pairs','solder','printer','bench','bench-notes'].includes(id) || (id === 'log' && !source?.closest('#computer, #notes'));
  const studio = ['gameday','shelf','goodbye','computer','terminal','pixels','keys','wires','stickers','camera','notes'].includes(id);
  const room = lab ? 'homelab' : studio ? 'studio' : undefined;
  if (room && office.dataset.room !== room) switchRoom(room, location.hash.split('/')[0] !== '#' + id);
  else close();
  reaction.classList.remove('visible');
  if (source) offerReturn(source, panel);
  for (const button of panel.querySelectorAll<HTMLElement>('[data-peer]')) {
    button.dataset.peer = previous === button.dataset.open ? 'back' : 'next';
  }
  panel.showModal();
  panel.scrollTop = 0;
  if (id === 'computer') {
    const wallpaper = document.querySelector<HTMLCanvasElement>('#wallpaper')!;
    const desktop = document.querySelector<HTMLCanvasElement>('#background')!.getContext('2d')!;
    const room = document.querySelector<HTMLImageElement>('#den')!;
    // Straighten the tilted monitor in the illustration.
    desktop.save();
    desktop.scale(desktop.canvas.width / monitor.width, desktop.canvas.height / monitor.height);
    desktop.transform(1, slope, 0, 1, 0, 0);
    desktop.translate(-monitor.x, -monitor.y);
    desktop.drawImage(room, 0, 0);
    desktop.restore();
    desktop.imageSmoothingEnabled = false;
    desktop.drawImage(wallpaper,0,0,208,120);
  }
  if (id === 'writing') read(data, true);
  if (id === 'projects') projectFolder(data);
  if (id === 'film') cinema.enter(previous === 'records');
  if (id === 'camera') camera(previous);
  if (id === 'window') {
    panel.querySelector('.leave span')!.textContent = office.dataset.room === 'homelab' ? 'Homelab' : 'Office';
    view.enter(previous === 'camera' || previous === 'radio');
  }
  if (id === 'records') {
    document.getElementById('soundtrack')!.hidden = previous !== 'film';
    editRecord(decode(data));
  }
  if (id === 'wires') wires();
}
document.getElementById('soundtrack')!.onclick = () => {
  if (!office.matches('.playing.on-record')) music.spin();
  open('film');
};
nap.onclick = () => {
  saver.hidden = false;
  saver.focus();
};
saver.onclick = () => { saver.hidden = true; nap.focus(); };
computer.addEventListener('close', () => { saver.hidden = true; });
computer.addEventListener('cancel', e => {
  if (saver.hidden) return;
  e.preventDefault();
  saver.click();
});
const dismiss = document.querySelector<HTMLTemplateElement>('#dismiss')!;
office.querySelectorAll('dialog').forEach(panel => {
  panel.prepend(dismiss.content.cloneNode(true));
  function dismissPanel() {
    if (history.state?.roomParent !== roomURL()) clearRoute(panel);
    panel.close();
  }
  panel.querySelector<HTMLButtonElement>('.close')!.onclick = dismissPanel;
  panel.addEventListener('click', e => {
    if (e.target !== panel) return;
    const { top, left, bottom, right } = panel.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dismissPanel();
  });
  // A new link to this same panel can arrive before its queued close event.
  let closingURL: string | undefined;
  panel.addEventListener('beforetoggle', event => {
    if ((event as ToggleEvent).newState === 'closed') closingURL = location.href;
  });
  panel.onclose = () => {
    if (office.closest('main') && !document.querySelector('dialog[open]')) {
      returnButton.remove();
      if (!closingURL || closingURL === location.href) clearRoute(panel, true);
    }
  };
});
// Only a trip made from a note or desktop icon has a return address.
function offerReturn(source: HTMLElement, destination: HTMLDialogElement) {
  const origin = source.closest<HTMLDialogElement>('.jottings, #computer');
  if (!origin) return;
  const sketch = source.closest<HTMLElement>('[data-note]')?.dataset.note;
  const label = origin === computer ? 'Desktop' : origin.id === 'notes' ? 'Desk notes' : 'Workbench notes';
  returnButton.dataset.from = origin.id;
  returnButton.textContent = '← ' + label;
  returnButton.onclick = () => {
    open(origin.id, sketch);
    source.focus();
  };
  if (sketch && destination.id === 'writing') destination.querySelector('.notebook-head')!.prepend(returnButton);
  else destination.querySelector('.close')!.after(returnButton);
}
office.querySelectorAll<HTMLElement>('[data-open]').forEach(b => b.onclick = () => open(b.dataset.open!, undefined, b));
function route(source?: HTMLAnchorElement) {
  if (!office.closest('main')) return;
  if (location.hash) {
    const [id,data] = location.hash.slice(1).split('/');
    if (id === 'homelab') return switchRoom('homelab');
    if (id === 'window' && data) {
      const seat = parseSeat(data);
      if (seat) {
        setView(seat.light, seat.sky);
        if (seat.loop) editRecord(seat.loop);
        music.select(seat.station);
      }
    }
    open(id,data,source);
  }
  else switchRoom('studio');
}
office.addEventListener('click', event => {
  if ((event.target as Element).closest('.spot')) office.classList.add('explored');
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"], a[href^="/#"]');
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.hash !== location.hash) {
    if (!location.hash || location.hash === '#homelab') {
      history.pushState({ ...history.state, roomParent: roomURL() }, '', link.hash);
    } else history.replaceState(history.state, '', link.hash);
  }
  route(link);
});
office.addEventListener('room:open', event => {
  const [id, data] = (event as CustomEvent<string>).detail.split('/');
  open(id, data);
});
window.addEventListener('hashchange', () => route());
document.addEventListener('astro:after-swap', () => route());

const hints = office.querySelector<HTMLButtonElement>('[data-hints]')!;
hints.onclick = () => {
  office.classList.add('explored');
  hints.setAttribute('aria-checked', String(!office.classList.toggle('no-hints')));
};

function enlarge() {
  const big = office.classList.toggle('expanded');
  expand.title = big ? 'Restore room size' : 'Enlarge room';
  expand.setAttribute('aria-label', expand.title);
  if (big) {
    const pan = office.querySelector<HTMLElement>('.pan')!;
    pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2;
    office.scrollIntoView();
  }
}
expand.onclick = enlarge;
window.addEventListener('keydown', e => {
  if (office.closest('main') && e.key === 'Escape' && !document.querySelector('dialog[open]') && office.classList.contains('expanded')) enlarge();
});

const rack = rackControls(office, say, () => found('power'), reason => {
  music.offline(reason);
  cinema.connection(reason);
});

const extras = labExtras(office, say, rack);
const pets = {
  cat: { x: 434, y: 488, replies: ['prrrrp', 'A little to the left.', 'Fine. I won’t log you out.'] },
  tabby: { x: 948, y: 528, replies: ['I’m in a meeting.', 'Yes, with my eyes closed.', '…zzzz.'] },
  dog: { x: 577, y: 754, replies: ['*one tail thump*', '*two tail thumps*', '*loses count*'] },
  pup: { x: 1010, y: 767, replies: ['You have a throwing arm.', 'I have a proposition.', 'It’s right there. It’s yellow.'] },
};
const pats = { cat: 0, tabby: 0, dog: 0, pup: 0 };
const alibi = ['I saw you do it.', 'I keep logs.', 'Type “cat” in the terminal.'];
const heart = document.querySelector<SVGGElement>('.pet-effect')!;
function pet(id: keyof typeof pets) {
  const { x, y, replies: usual } = pets[id];
  const inBox = office.dataset.room === 'homelab';
  const replies = id === 'cat' && rack.blackouts() ? alibi : inBox ? ['I took the shortcut.', 'Please keep the box.', 'It’s a very good box.'] : usual;
  const reply = replies[pats[id]++ % replies.length];
  say(reply, inBox ? 41 : Math.max(25, x/15.36), inBox ? 36 : 100 - y/10.24 + 5, petNames[id]);
  heart.setAttribute('transform', `translate(${x} ${y})`);
  office.classList.add('purring');
  if (id === 'cat' || id === 'tabby') scratchCat();
  if (pats.dog && pats.pup) found('dogs');
}

const colors = [['Ice','#78baff'], ['Ruby','#ff4433'], ['Lime','#aff24f'], ['White','#ffffff'], ['Amber','transparent']];
let rgb = 0;
function cycleLights() {
  const [name, color] = colors[rgb];
  office.style.setProperty('--rgb', color);
  rgb = (rgb + 1) % colors.length;
  return name;
}
let drinks = 0;
const plant = ['Thanks.', 'I’m good, actually.', 'Is that a duck?', 'Get a mop.'];
const tricks: Record<string, () => void> = {
  plug: () => rack.toggle('mains'),
  patch: () => rack.toggle('uplink'),
  box: () => pet('cat'),
  worklight: () => { office.classList.toggle('worklight-off'); },
  'lab-plant': extras.search,
  'lab-radio': () => open('bench'),
  'board-kit': () => open('lights'),
  drivers: extras.loosen,
  parts: () => open('pairs'),
  meter: extras.measure,
  iron: () => open('solder'),
  laptop: extras.ping,
  tools: extras.toolbox,
  core: () => open('log'),
  speaker: () => say(music.next(), 76, 54),
  lamp: () => {
    const off = office.classList.toggle('lamp-off');
    say(off ? 'Okay, one more game.' : 'What time is it?', 78, 60);
  },
  cat: () => pet('cat'),
  tabby: () => pet('tabby'),
  dog: () => pet('dog'),
  pup: () => pet('pup'),
  ball: () => pats.pup ? say('YES. THAT ONE.', 60, 26, petNames.pup) : say('Somewhere, a tail starts up.', 60, 26),
  plant: () => say(plant[Math.min(drinks++, plant.length - 1)], 53, 72),
  headphones: () => { if (rack.available()) music.toggle(); else open('lab'); },
  computer: () => open('computer'),
  macbook: () => open('projects'),
  terminal: () => open('terminal'),
  pc: cycleLights,
};

office.querySelectorAll<HTMLButtonElement>('[data-object]').forEach(button => {
  const id = button.dataset.object!;
  button.onclick = tricks[id] ?? (() => open(id));
});

const loadArt = pixelPad(applied => {
  if (applied) found('pixel');
  close();
  if (office.dataset.room !== 'studio') switchRoom('studio', true);
  say(applied ? 'This one’s going on the big screen.' : 'I missed those mountains.', 25, 69);
});
const books = office.querySelectorAll<HTMLButtonElement>('[data-book]');
const bookmark = office.querySelector<HTMLCanvasElement>('#bookmark-art')!;
let book = shelf[0];
function readBook(id: string) {
  book = shelf.find(item => item.id === id) ?? shelf[0];
  for (const button of books) button.setAttribute('aria-pressed', String(book.id === button.dataset.book));
  bookmark.setAttribute('aria-label', book.alt);
  paintBookmark(bookmark.getContext('2d')!, book);
  document.getElementById('book-note')!.textContent = book.note;
}
for (const button of books) button.onclick = () => {
  readBook(button.dataset.book!);
  if (location.hash.split('/')[0] === '#shelf') history.replaceState(history.state, '', '#shelf/' + book.id);
};
document.getElementById('remix-art')!.onclick = () => {
  loadArt(book);
  open('pixels');
};
readBook(book.id);
const flags = pennants(office, message => {
  switchRoom('studio', true);
  const flag = office.querySelector<HTMLButtonElement>('[data-object="gameday"]')!;
  flag.focus({ preventScroll: true });
  flag.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  say(message, 56, 66);
});
const setView = outside(office, () => found('dusk'), flags.tick);
printer(office, () => {
  close();
  const machine = office.querySelector<HTMLButtonElement>('[data-object="printer"]')!;
  machine.focus({ preventScroll: true });
  document.getElementById('shelf-print')!.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const stars = document.getElementById('print-sparkle')!;
  stars.animate([{opacity: 1}, {opacity: 1, offset: .5}, {opacity: 0}], 2400);
});
const editRules = houseRules(office, {
  pc: () => 'PC · ' + cycleLights(),
  radio: music.nextSong,
  light() {
    document.getElementById('lighting')!.click();
    return office.dataset.light === 'night' ? 'Lights out' : 'Good morning';
  },
  weather() {
    const rain = office.dataset.weather !== 'rain';
    office.querySelector<HTMLButtonElement>(rain ? '[data-sky="rain"]' : '[data-sky="clear"]')!.click();
    return rain ? 'Rain in KC' : 'Clear skies';
  },
}, source => {
  switchRoom('studio', true);
  if (source) {
    source.focus({ preventScroll: true });
    source.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    source.click();
  } else say(document.getElementById('wiring')!.classList.contains('active') ? 'House rules saved.' : 'All unplugged.');
});
toys();
goodbye();
oscilloscope();
terminal(office, open, () => {
  setView('night','rain');
  open('window');
}, cycleLights, rack);
route();
