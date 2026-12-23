// Pressing a switch twice cancels it, so a set of switches is also a way back.
export function lightsAfter(presses: Set<number>) {
  const lights = Array<boolean>(16).fill(false);
  for (const key of presses) {
    for (let i = 0; i < lights.length; i++) {
      const dx = Math.abs(key % 4 - i % 4);
      const dy = Math.abs(Math.floor(key / 4) - Math.floor(i / 4));
      if (dx + dy <= 1) lights[i] = !lights[i];
    }
  }
  return lights;
}

function lightsOut() {
  const board = [...document.querySelectorAll<HTMLButtonElement>('.led-grid button')];
  const report = document.getElementById('lights-report')!;
  const hint = document.getElementById('suggest-switch')!;
  const reset = document.getElementById('reset-lights')!;
  const next = document.getElementById('next-board')!;
  let seed = [0, 6, 13];
  let presses = new Set(seed);
  let moves = 0;
  function render() {
    const lights = lightsAfter(presses);
    const solved = !lights.some(Boolean);
    board.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(lights[i]));
      button.classList.remove('suggested');
      button.disabled = solved;
    });
    next.hidden = !solved;
    hint.hidden = reset.hidden = solved;
    report.textContent = solved ? 'Out in ' + moves + '. Goodnight, KC.' : moves + (moves === 1 ? ' move' : ' moves');
    if (solved) next.focus();
  }
  board.forEach((button, i) => button.onclick = () => {
    if (!presses.delete(i)) presses.add(i);
    moves++;
    render();
  });
  hint.onclick = () => {
    const [index] = presses;
    const first = board[index];
    first.classList.add('suggested');
    first.focus();
    report.textContent = first.getAttribute('aria-label');
  };
  function start() {
    presses = new Set(seed);
    moves = 0;
    render();
    board[0].focus();
  }
  reset.onclick = start;
  next.onclick = () => {
    const count = Math.min(seed.length + 1, 7);
    do {
      const keys = new Set<number>();
      while (keys.size < count) keys.add(Math.floor(Math.random()*16));
      seed = [...keys];
    } while (!lightsAfter(new Set(seed)).some(Boolean));
    start();
  };
  render();
}

const parts = ['LED', 'resistor', 'fan', 'battery', 'capacitor', 'chip'];

function junkDrawer() {
  const drawers = [...document.querySelectorAll<HTMLButtonElement>('[data-drawer]')];
  const report = document.getElementById('pairs-report')!;
  const shuffle = document.getElementById('shuffle-parts')!;
  let deck: number[];
  let first: number | undefined;
  let turns = 0;
  let timer: number;
  const pairs = new Set<number>();

  function show(index: number, open: boolean) {
    const button = drawers[index];
    button.classList.toggle('revealed',open);
    button.disabled = pairs.has(index);
    button.setAttribute('aria-label', 'Drawer ' + (index+1) + (open ? ', ' + parts[deck[index]] : ''));
    const part = button.querySelector('use')!;
    if (open) part.setAttribute('href','#part-' + deck[index]);
    else part.removeAttribute('href');
  }
  function deal() {
    clearTimeout(timer);
    deck = drawers.map((_,i) => i % parts.length);
    for (let i = deck.length-1; i>0; i--) {
      const j = Math.floor(Math.random() * (i+1));
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    turns = 0;
    first = undefined;
    pairs.clear();
    drawers.forEach((_,i) => show(i,false));
    report.textContent = '0 / 6 pairs';
    shuffle.textContent = 'Shuffle';
  }
  function hideMisses() {
    clearTimeout(timer);
    drawers.forEach((b,i) => {
      if (b.classList.contains('revealed') && !pairs.has(i)) show(i, false);
    });
  }
  drawers.forEach((button, i) => button.onclick = () => {
    if (first === i) return;
    if (first === undefined) {
      hideMisses();
      show(i,true);
      first = i;
      report.textContent = 'One ' + parts[deck[i]] + '…';
      return;
    }
    turns++;
    const match = deck[first] === deck[i];
    if (match) {
      pairs.add(first);
      pairs.add(i);
      show(first,true);
    } else timer = window.setTimeout(hideMisses, 1050);
    show(i,true);
    first = undefined;
    const found = pairs.size / 2;
    report.textContent = found === parts.length ? 'All six in ' + turns + ' tries!' :
      (match ? 'A pair! ' : 'Nope. ') + found + ' / 6';
    if (found === parts.length) {
      shuffle.textContent = 'Play again';
      shuffle.focus();
    } else if (match) drawers.find(b => !b.disabled)?.focus({ preventScroll:true });
  });
  shuffle.onclick = () => { deal(); drawers[0].focus(); };
  deal();
}

export function ironTarget(joint: number) {
  const center = [60, 42, 73, 36, 64][joint];
  const margin = 14 - joint * 1.5;
  return { left: center - margin, right: center + margin };
}

function solder() {
  const panel = document.querySelector<HTMLDialogElement>('#solder')!;
  const joints = [...panel.querySelectorAll('[data-joint]')];
  const button = document.getElementById('heat')!;
  const report = document.getElementById('iron-report')!;
  const manual = panel.querySelector<HTMLInputElement>('#manual-heat')!;
  const step = document.getElementById('step-heat')!;
  manual.checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let heat = 0;
  let joint = 0;
  let attempts = 0;
  let start = 0;
  let frame = 0;

  function ready(message = '') {
    cancelAnimationFrame(frame);
    frame = 0;
    const done = joint === joints.length;
    panel.classList.toggle('complete',done);
    joints.forEach((pad,i) => {
      pad.classList.toggle('joined', i < joint);
      pad.classList.toggle('current', i === joint);
    });
    const { left, right } = ironTarget(done ? 0 : joint);
    panel.style.setProperty('--start', left + '%');
    panel.style.setProperty('--width', right - left + '%');
    heat = 0;
    panel.style.setProperty('--heat', '0%');
    report.textContent = done ? 'It lives! ' + attempts + ' tries. Check the toolbox.' : message + joint + ' / 5';
    step.hidden = done || !manual.checked;
    button.textContent = done ? 'Another badge' : manual.checked ? 'Lift iron' : 'Start iron';
    if (done) document.getElementById('soldered-badge')!.removeAttribute('visibility');
  }
  function warm(t: number) {
    heat = t;
    const { left, right } = ironTarget(joint);
    if (heat > 100) {
      attempts++;
      return ready('Too hot. ');
    }
    panel.style.setProperty('--heat', heat + '%');
    const cue = heat < left ? 'Warming…' : heat <= right ? 'Lift now!' : 'Too hot!';
    if (report.textContent !== cue) report.textContent = cue;
    if (!manual.checked) frame = requestAnimationFrame(tick);
  }
  function temperature() {
    return (performance.now() - start) * 100 / (2100 - joint * 170);
  }
  function tick() {
    warm(temperature());
  }
  step.onclick = () => warm(heat + 10);
  manual.onchange = () => ready();
  button.onclick = () => {
    if (joint === joints.length) {
      joint = attempts = 0;
      ready();
    } else if (!frame && !manual.checked) {
      button.textContent = 'Lift iron';
      start = performance.now();
      tick();
    } else {
      attempts++;
      if (!manual.checked) heat = temperature();
      const { left, right } = ironTarget(joint);
      if (heat >= left && heat <= right) {
        joint++;
        ready('Clean! ');
      } else ready(heat < left ? 'Too cold. ' : 'Too hot. ');
    }
  };
  panel.addEventListener('close', () => { if (frame || heat) ready(); });
  ready();
}

const lines = [
  'the cat has root access',
  'give me five more minutes',
  'it worked before i fixed it',
  'the dog can spell walk',
  'i left one screw on the desk',
  'can we keep the box',
  'save a seat at allen fieldhouse',
  'one more lap around the track',
  'a compiler written in go',
];
function race() {
  const panel = document.getElementById('keys')!;
  const input = document.querySelector<HTMLInputElement>('#typing')!;
  const prompt = document.getElementById('copy-line')!;
  const next = document.getElementById('next-line')!;
  const report = document.getElementById('race-report')!;
  const intro = report.textContent;
  let index = 0;
  let start: number | undefined;
  let letters: HTMLElement[];
  let frame = 0;
  function reset() {
    cancelAnimationFrame(frame);
    input.value = '';
    input.readOnly = false;
    start = undefined;
    report.textContent = intro;
    panel.style.setProperty('--you','0%');
    panel.style.setProperty('--cat','0%');
    letters = [...lines[index]].map(c => {
      const span = document.createElement('span');
      span.textContent = c;
      return span;
    });
    prompt.replaceChildren(...letters);
  }
  function chase() {
    if (start === undefined) return;
    const progress = Math.min(1,(performance.now()-start) / (400 * letters.length));
    panel.style.setProperty('--cat', progress * 100 + '%');
    if (progress < 1) frame = requestAnimationFrame(chase);
    else report.textContent = 'The cat finished first. Keep typing to see your speed.';
  }
  input.addEventListener('paste', event => {
    event.preventDefault();
    report.textContent = 'No pasting. The cat has to type it, too.';
  });
  input.oninput = () => {
    if (start === undefined) {
      if (input.value.length > 1) {
        input.value = '';
        report.textContent = 'Type one letter at a time.';
        return;
      }
      start = performance.now();
      chase();
    }
    const typed = input.value.toLowerCase();
    const line = lines[index];
    let correct = 0;
    letters.forEach((letter,i) => {
      letter.className = i >= typed.length ? '' : typed[i] === line[i] ? 'right' : 'wrong';
      if (correct === i && typed[i] === line[i]) correct++;
    });
    panel.style.setProperty('--you', 100 * correct / letters.length + '%');
    if (typed !== line) return;
    cancelAnimationFrame(frame);
    input.readOnly = true;
    const elapsed = Math.max(1,performance.now() - start);
    report.textContent = (elapsed < letters.length * 400 ? 'You win!' : 'Cat wins!') + ' ' + Math.round(12000 * letters.length / elapsed) + ' wpm';
    next.focus();
  };
  next.onclick = () => {
    index = (index + 1) % lines.length;
    reset();
    input.focus();
  };
  panel.addEventListener('close',reset);
  reset();
}

export function toys() {
  lightsOut();
  junkDrawer();
  solder();
  race();
}
