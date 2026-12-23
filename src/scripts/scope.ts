type Shape = 'sine' | 'triangle' | 'square';
interface Signal { shape: Shape; rate: number; gain: number }

export function trace({ shape, rate, gain }: Signal) {
  const points: string[] = [];
  for (let x = 0; x <= 500; x++) {
    const phase = x * rate / 500;
    const sine = Math.sin(phase * 2 * Math.PI);
    const wave = shape === 'square' ? (phase % 1 < .5 ? 1 : -1) :
      shape === 'triangle' ? 2 * Math.asin(sine) / Math.PI : sine;
    points.push(x + ' ' + (90 - gain * 15 * wave).toFixed(1));
  }
  return 'M' + points.join('L');
}

export function oscilloscope() {
  const panel = document.getElementById('scope')!;
  const rate = panel.querySelector<HTMLInputElement>('#rate')!;
  const gain = panel.querySelector<HTMLInputElement>('#gain')!;
  const shapes = [...panel.querySelectorAll<HTMLButtonElement>('[data-shape]')];
  const next = panel.querySelector<HTMLButtonElement>('#next-signal')!;
  const match = document.getElementById('match')!;
  const inputs = [rate,gain];
  let level = 0;
  let audio: AudioContext | undefined;
  let shape: Shape = 'sine';
  const targets: Signal[] = [
    { shape: 'sine', rate: 5, gain: 4 },
    { shape: 'square', rate: 2, gain: 3 },
    { shape: 'triangle', rate: 6, gain: 5 },
  ];
  function signal(): Signal {
    return { shape, rate: rate.valueAsNumber, gain: gain.valueAsNumber };
  }
  function draw() {
    for (const b of shapes) b.setAttribute('aria-pressed', String(b.dataset.shape === shape));
    for (const input of inputs) panel.querySelector('output[for="' + input.id + '"]')!.textContent = input.value;
    const current = signal();
    const path = trace(current);
    document.getElementById('user-wave')!.setAttribute('d', path);
    document.getElementById('little-wave')!.setAttribute('d', path);
    const target = targets[level];
    const solved = current.shape === target.shape && current.rate === target.rate && current.gain === target.gain;
    next.hidden = !solved;
    match.textContent = solved ? ['First signal matched.', 'Second signal matched.', 'All three signals matched.'][level] :
      'Line up the green wave with the dashes.';
  }
  function start() {
    const target = targets[level];
    document.getElementById('target-wave')!.setAttribute('d', trace(target));
    document.getElementById('signal-goal')!.textContent = 'Target ' + target.shape + ', rate ' + target.rate + ', gain ' + target.gain;
    document.getElementById('signal-index')!.textContent = (level + 1) + ' / ' + targets.length;
    next.textContent = level === 2 ? 'Play again' : 'Next signal';
    draw();
  }
  next.onclick = () => {
    level = (level + 1) % targets.length;
    if (!level) {
      for (const target of targets) {
        target.rate = 1 + Math.floor(Math.random() * 8);
        target.gain = 1 + Math.floor(Math.random() * 5);
      }
    }
    start();
    shapes[0].focus();
  };
  shapes.forEach(b => b.onclick = () => { shape = b.dataset.shape as Shape; draw(); });
  for (const input of inputs) input.oninput = draw;
  document.getElementById('listen')!.onclick = async () => {
    try {
      audio ??= new AudioContext();
      await audio.resume();
      const note = audio.createOscillator();
      const volume = audio.createGain();
      const now = audio.currentTime;
      const current = signal();
      note.type = current.shape;
      note.frequency.value = current.rate * 90;
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(current.gain * .018, now + .025);
      volume.gain.exponentialRampToValueAtTime(.0001, now + .65);
      note.connect(volume).connect(audio.destination);
      note.start();
      note.stop(now + .7);
    } catch { match.textContent = 'Couldn’t start audio in this browser.'; }
  };
  start();
}
