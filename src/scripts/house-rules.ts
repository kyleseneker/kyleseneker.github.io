// Positions are permanent in share links. Each trigger stores 0 (empty) or a 1-based effect.
export const triggers = [
  { label: 'Pet a cat', objects: ['cat', 'tabby'], color: '#ffb84d' },
  { label: 'Pet a dog', objects: ['dog', 'pup'], color: '#88c3ff' },
  { label: 'Water plant', objects: ['plant'], color: '#b4de6c' },
  { label: 'Tap the ball', objects: ['ball'], color: '#ff8163' },
  { label: 'Flip lamp', objects: ['lamp'], color: '#ffe6a4' },
];

export const effects = [
  { key: 'pc', label: 'PC colors', description: 'cycle the PC lights' },
  { key: 'radio', label: 'Next song', description: 'cue the next song' },
  { key: 'light', label: 'Day / night', description: 'switch between day and night' },
  { key: 'hearts', label: 'Pixel hearts', description: 'send hearts flying' },
  { key: 'weather', label: 'Rain / sun', description: 'toggle the rain' },
] as const;

type Effect = typeof effects[number]['key'];
type Point = { x: number; y: number };

export function readWiring(code?: string | null) {
  if (!code || code.length !== triggers.length || /[^0-5]/.test(code)) return;
  const wires = Array.from(code, Number);
  const outputs = wires.filter(Boolean);
  if (new Set(outputs).size === outputs.length) return wires;
}

export function patch(wires: number[], input: number, output: number) {
  return wires.map((value, i) => value === output ? 0 : i === input ? output : value);
}

function shuffle() {
  const wires = effects.map((_, i) => i + 1);
  for (let i = wires.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [wires[i], wires[other]] = [wires[other], wires[i]];
  }
  return wires;
}

function burst(scene: HTMLElement, origin: Point) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (let i = 0; i < (still ? 5 : 17); i++) {
    const heart = document.createElement('i');
    heart.className = 'rule-heart';
    heart.style.left = origin.x + '%';
    heart.style.top = origin.y + '%';
    heart.style.background = ['#ff7356','#ffb433','#ff4945','#fff0be'][i % 4];
    const angle = (i / (still ? 4 : 16) - .5) * 2.3;
    const distance = scene.clientWidth * (.08 + Math.random() * .13);
    const dx = Math.sin(angle) * distance;
    const dy = Math.cos(angle) * distance;
    scene.append(heart);
    if (still) {
      heart.style.transform = `translate(${dx}px,${-dy}px)`;
      window.setTimeout(() => heart.remove(), 1400);
      continue;
    }
    const frames = Array.from({ length: 24 }, (_, n) => {
      const t = n / 23;
      const y = -2.5 * dy * t + distance * 2.15 * t * t;
      return { transform: `translate(${dx * t}px, ${y}px) scale(${1 - .45 * t})`, opacity: Math.min(1, 4 * (1 - t)) };
    });
    heart.animate(frames, { duration: 850 + Math.random() * 470, fill: 'both' }).onfinish = () => heart.remove();
  }
}

function position(button: HTMLElement): Point {
  return { x: parseFloat(button.style.left), y: parseFloat(button.style.top) };
}

export function houseRules(office: HTMLElement, actions: Record<Exclude<Effect, 'hearts'>, () => string>,
  tryInOffice: (source?: HTMLButtonElement) => void) {
  const key = 'kyle.rules';
  const scene = office.querySelector<HTMLElement>('.scene.studio-only')!;
  const panel = office.querySelector<HTMLDialogElement>('#rules')!;
  const inputs = [...panel.querySelectorAll<HTMLButtonElement>('[data-trigger]')];
  const outputs = [...panel.querySelectorAll<HTMLButtonElement>('[data-effect]')];
  const cords = panel.querySelector<SVGSVGElement>('.patchcords')!;
  const paths = [...cords.querySelectorAll('g')];
  const status = panel.querySelector<HTMLElement>('#rule-status')!;
  const mode = panel.querySelector<HTMLElement>('#rules-mode')!;
  const apply = panel.querySelector<HTMLButtonElement>('#apply-rules')!;
  const share = panel.querySelector<HTMLButtonElement>('#copy-rules')!;
  const url = panel.querySelector<HTMLInputElement>('#rules-url')!;
  const clear = panel.querySelector<HTMLButtonElement>('#clear-rules')!;
  const control = office.querySelector<HTMLButtonElement>('#wiring')!;
  const find = (id: string) => scene.querySelector<HTMLButtonElement>(`[data-object="${id}"]`)!;
  const sources = triggers.map(trigger => trigger.objects.map(find));
  const signal = scene.querySelector<SVGSVGElement>('.rule-signal')!;
  let endSignal: number;
  let active: number[] | undefined;
  try { active = readWiring(localStorage.getItem(key)); } catch { /* Session only. */ }
  let draft: number[];
  let selected = 0;

  function run(i: number, button: HTMLButtonElement) {
    const effect = effects[(active?.[i] ?? 0) - 1];
    if (!effect) return;
    signal.setAttribute('hidden', '');
    clearTimeout(endSignal);
    const origin = position(button);
    let message: string;
    if (effect.key === 'hearts') {
      burst(scene, origin);
      message = 'Love overload';
    } else {
      message = actions[effect.key]();
      const target = position(find(effect.key === 'light' || effect.key === 'weather' ? 'window' : effect.key));
      const mid = Math.max(4, Math.min(origin.y, target.y) - 20);
      const d = `M${origin.x} ${origin.y} Q${(origin.x+target.x)/2} ${mid} ${target.x} ${target.y}`;
      signal.style.color = triggers[i].color;
      for (const path of signal.querySelectorAll('path')) path.setAttribute('d', d);
      signal.removeAttribute('hidden');
      endSignal = window.setTimeout(() => signal.setAttribute('hidden', ''), 900);
    }
    const detail = document.createElement('small');
    detail.textContent = '→ ' + message;
    scene.querySelector('.reaction')!.append(detail);
  }

  function mark() {
    control.classList.toggle('active', !!active?.some(Boolean));
    sources.forEach((buttons, i) => {
      for (const b of buttons) {
        b.classList.toggle('wired', !!active?.[i]);
        b.style.setProperty('--wire', triggers[i].color);
        const label = b.querySelector('.tooltip')!.textContent;
        const effect = effects[(active?.[i] ?? 0) - 1];
        b.setAttribute('aria-label', effect ? label + ' and ' + effect.description : label!);
      }
    });
  }
  mark();
  sources.forEach((buttons, i) => {
    for (const b of buttons) b.addEventListener('click', () => run(i, b));
  });

  function wire(i: number, x = 100, y = draft[i] * 100 - 50) {
    const strands = paths[i].querySelectorAll('path');
    if (y < 0) {
      for (const p of strands) p.removeAttribute('d');
      return;
    }
    const start = i * 100 + 50;
    const bend = Math.abs(start - y) < 50 ? 30 : 12;
    const d = `M0 ${start} C${x*.46} ${start+bend} ${x*.54} ${y+bend} ${x} ${y}`;
    for (const p of strands) p.setAttribute('d', d);
  }
  function draw() {
    url.hidden = true;
    const empty = !draft.some(Boolean);
    apply.textContent = empty ? 'Save' : draft[selected] ? 'Save & try' : 'Save rules';
    share.disabled = clear.disabled = empty;
    const connected = effects[draft[selected] - 1];
    status.textContent = connected ? triggers[selected].label + ' → ' + connected.description :
      empty ? 'No connections. Pick an effect to start.' : triggers[selected].label + ' → pick an effect';
    inputs.forEach((button, i) => {
      const output = draft[i];
      button.setAttribute('aria-pressed', String(i === selected));
      button.setAttribute('aria-label', triggers[i].label + (output ? ', ' + effects[output-1].description : ', unplugged'));
      button.querySelector('i')!.textContent = output ? String(i + 1) : '';
      wire(i);
    });
    outputs.forEach((button, i) => {
      const source = draft.indexOf(i + 1);
      button.style.setProperty('--cable', triggers[source]?.color ?? '');
      button.setAttribute('aria-pressed', String(source === selected));
      const from = source < 0 ? '' : ', connected to ' + triggers[source].label;
      button.setAttribute('aria-label', effects[i].label + from);
      button.querySelector('i')!.textContent = source < 0 ? '' : String(source + 1);
    });
    cords.append(paths[selected]);
  }
  function connect(output: number) {
    const previous = draft.indexOf(output);
    draft = patch(draft, selected, output);
    draw();
    if (previous >= 0 && previous !== selected) {
      status.textContent = effects[output - 1].label + ' moved from “' + triggers[previous].label + '” to “' + triggers[selected].label + '”';
    }
  }
  outputs.forEach((button, i) => button.onclick = () => connect(i + 1));
  inputs.forEach((button, i) => {
    button.onclick = () => {
      if (selected !== i) { selected = i; draw(); }
    };
    button.onpointerdown = event => {
      if (event.button !== 0 || !event.isPrimary) return;
      selected = i;
      draw();
      button.setPointerCapture(event.pointerId);
    };
    const under = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>('[data-effect]');
    button.onpointermove = event => {
      if (!button.hasPointerCapture(event.pointerId)) return;
      const box = cords.getBoundingClientRect();
      const target = under(event);
      outputs.forEach(b => b.classList.toggle('over', b === target));
      const x = (event.clientX - box.left) * 100 / box.width;
      const y = (event.clientY - box.top) * 500 / box.height;
      wire(i, Math.min(100, Math.max(0, x)), Math.min(475, Math.max(25, y)));
    };
    button.onpointerup = event => {
      if (!button.hasPointerCapture(event.pointerId)) return;
      const target = under(event);
      if (target) connect(outputs.indexOf(target) + 1);
    };
    button.onlostpointercapture = () => {
      outputs.forEach(b => b.classList.remove('over'));
      wire(i);
    };
  });
  panel.querySelector<HTMLButtonElement>('#mix-rules')!.onclick = () => {
    draft = shuffle();
    draw();
  };
  clear.onclick = () => {
    draft.fill(0);
    draw();
    apply.focus();
  };
  share.onclick = async () => {
    const link = new URL('/#rules/' + draft.join(''), location.origin);
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = 'Link copied.';
    } catch {
      status.textContent = 'Copy this link to share your rules.';
      url.hidden = false;
      url.value = link.href;
      url.select();
    }
  };
  apply.onclick = () => {
    active = [...draft];
    try { localStorage.setItem(key, active.join('')); } catch { /* Session only. */ }
    mark();
    tryInOffice(active[selected] ? sources[selected][0] : undefined);
  };
  return (code?: string) => {
    const shared = readWiring(code);
    draft = [...(shared ?? active ?? [3,2,5,0,0])];
    selected = Math.max(0, draft.findIndex(Boolean));
    mode.textContent = shared ? 'Shared rules · Preview' : active ? 'Office automation' : 'Office automation · Sample';
    draw();
    if (code && !shared) status.textContent = 'Invalid link. Showing your usual setup.';
  };
}
