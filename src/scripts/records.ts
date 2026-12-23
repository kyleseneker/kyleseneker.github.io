import { dialNumber, loopStation } from '../data/stations';
import type { radio } from './radio';
import { decode, encode, familyLoop, type Pattern } from './share';

const keys = [523.25,440,392,329.63,293.66,261.63];
const storage = 'kyle.record';
const demo = { bpm: 76, tone: 0, rows: [0,16,5,17,64,133,68,17] };

export function savedRecord() {
  try { return decode(localStorage.getItem(storage)) ?? structuredClone(demo); }
  catch { return structuredClone(demo); }
}

// Keep the second pass, so notes ringing across the loop boundary are audible.
export async function renderLoop({ bpm,tone,rows }: Pattern) {
  const rate = 24000;
  const frames = Math.round(rate * 240 / bpm);
  const studio = new OfflineAudioContext(1, frames * 2, rate);
  const audio = studio.createBuffer(1, frames * 2, rate);
  const samples = audio.getChannelData(0);
  rows.forEach((line,r) => {
    for (let step = 0; step < 16; step++) {
      if (!(line & (1 << (step % 8)))) continue;
      const at = Math.round(step * frames / 8);
      const length = r < 6 ? [1.3,1.6,.65][tone] : .36;
      for (let i = 0; i < length * rate && at + i < samples.length; i++) {
        const t = i / rate;
        const attack = Math.min(1,t * 160);
        if (r < 6) {
          const f = t * keys[r] * Math.PI * 2;
          const harmonic = [.35,.57,.4][tone] * Math.sin(f * [2,3.02,2.01][tone]) * Math.exp(-t*10);
          samples[at+i] += .19 * attack * Math.exp(-6*t/length) * (Math.sin(f) + harmonic + .16*Math.sin(4*f));
        } else if (r === 6) {
          samples[at+i] += .23 * attack * (Math.random()*2-1 + .36*Math.sin(1160*t)) * Math.exp(-t*22);
        } else {
          samples[at+i] += .58 * attack * Math.sin(305*t + 14*(1-Math.exp(-t*48))) * Math.exp(-t*14);
        }
      }
    }
  });
  const source = studio.createBufferSource();
  source.buffer = audio;
  const filter = studio.createBiquadFilter();
  filter.frequency.value = [1900,4200,3200][tone];
  source.connect(filter).connect(studio.destination);
  source.start();
  const rendered = await studio.startRendering();
  const loop = studio.createBuffer(1,frames,rate);
  loop.getChannelData(0).set(rendered.getChannelData(0).subarray(frames));
  return loop;
}

export function records(music: ReturnType<typeof radio>) {
  const panel = document.querySelector<HTMLDialogElement>('#records')!;
  const pads = [...panel.querySelectorAll<HTMLButtonElement>('[data-pad]')];
  const steps = [...panel.querySelectorAll<HTMLElement>('[data-step]')];
  const tones = [...panel.querySelectorAll<HTMLButtonElement>('[data-tone]')];
  const tempo = panel.querySelector<HTMLInputElement>('#tempo')!;
  const status = document.getElementById('loop-status')!;
  const sharedLoop = document.getElementById('shared-loop')!;
  const url = document.querySelector<HTMLInputElement>('#loop-url')!;
  let pattern = savedRecord();
  let original: Pattern | undefined;
  let familyPreview = false;
  let active = -1;
  let request = 0;

  function highlight() {
    if (!panel.open) return;
    const beat = music.position();
    if (active !== beat) {
      active = beat;
      steps.forEach((step,i) => step.classList.toggle('beat',i === active));
      pads.forEach((pad,i) => pad.classList.toggle('beat',i%8 === active));
    }
    request = requestAnimationFrame(highlight);
  }
  function update(mode: 'edit' | 'load' | 'initial' = 'edit') {
    tempo.value = String(pattern.bpm);
    document.getElementById('bpm')!.textContent = tempo.value;
    pads.forEach((pad,i) => pad.setAttribute('aria-pressed',String(!!(pattern.rows[i>>3] & (1<<(i%8))))));
    tones.forEach((b,i) => b.setAttribute('aria-pressed',String(i===pattern.tone)));
    if (mode === 'initial') return;
    music.setRecord(pattern, !!original);
    url.hidden = true;
    sharedLoop.hidden = !original;
    document.getElementById('dedication')!.hidden = !original || !familyPreview;
    const family = !!original && familyPreview && encode(pattern) === familyLoop;
    document.getElementById('records-title')!.textContent = family ? 'Five of us' : original ? 'Remix' : 'Your loop';
    panel.querySelector('.eyebrow')!.textContent = original ? 'Shared loop' : 'Room radio · ' + dialNumber(loopStation);
    status.textContent = '';
    if (mode === 'load') return;
    if (location.hash.startsWith('#records/')) history.replaceState(history.state,'','#records');
    if (original) return;
    try {
      localStorage.setItem(storage,encode(pattern));
      status.textContent = 'Saved here';
    } catch {
      status.textContent = 'Session only';
    }
  }
  pads.forEach((b,i) => {
    b.onclick = () => { pattern.rows[i>>3] ^= 1<<(i%8); update(); };
    b.onfocus = () => pads.forEach(pad => pad.tabIndex = pad===b ? 0 : -1);
    b.onkeydown = e => {
      const delta = {ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];
      if (!delta) return;
      e.preventDefault();
      pads[(i + delta + 64) % 64].focus();
    };
  });
  tones.forEach((b,i) => b.onclick = () => { pattern.tone = i; update(); });
  tempo.oninput = () => { document.getElementById('bpm')!.textContent = tempo.value; };
  tempo.onchange = () => { pattern.bpm = Number(tempo.value); update(); };
  document.getElementById('spin')!.onclick = music.spin;
  document.getElementById('erase')!.onclick = () => { pattern.rows.fill(0); update(); };
  document.getElementById('fill')!.onclick = () => {
    pattern.rows = [0,0,0,0,0,17,68,Math.random() < .5 ? 17 : 41];
    for (let i = 0; i < 8; i++) {
      if (i%2 && Math.random()<.5) continue;
      pattern.rows[Math.floor(Math.random()*5)] |= 1<<i;
    }
    update();
  };
  document.getElementById('keep-loop')!.onclick = () => {
    original = undefined;
    update();
  };
  document.getElementById('restore-loop')!.onclick = () => {
    if (!original) return;
    pattern = original;
    original = undefined;
    if (location.hash.startsWith('#records/')) history.replaceState(history.state,'','#records');
    update('load');
  };
  document.getElementById('copy-loop')!.onclick = async () => {
    const link = new URL(location.pathname, location.origin);
    link.hash = 'records/' + encode(pattern);
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = 'Link copied';
    } catch {
      url.hidden = false;
      url.value = link.href;
      url.select();
      status.textContent = 'Copy the link below';
    }
  };
  panel.addEventListener('close', () => {
    if (!panel.open) cancelAnimationFrame(request);
  });
  update('initial');
  return (incoming?: Pattern) => {
    if (incoming) {
      original ??= pattern;
      familyPreview = encode(incoming) === familyLoop;
      pattern = incoming;
      update('load');
    }
    cancelAnimationFrame(request);
    highlight();
  };
}
