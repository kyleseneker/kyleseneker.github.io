// Antenna tips in the panorama's SVG viewBox.
const lights = [[701,292],[793,257],[895,281],[1248,320],[1351,300]];

function flock(ctx: CanvasRenderingContext2D, x: number, y: number, age: number) {
  const direction = x < 836 ? 1 : -1;
  ctx.fillStyle = '#272738';
  for (let i = 0; i < 7; i++) {
    const t = age - i * .07;
    if (t < 0 || t > 4) continue;
    const wing = Math.cos(t * 12 + i) * 6;
    const span = 8 + 3 * Math.sin(i);
    const dx = x + direction * (t * 95 - i * 13);
    const dy = y - 90 * (1 - Math.exp(-t)) + Math.sin(i * 4.1) * (14 + t*6) + 3 * Math.sin(t*5+i);
    ctx.globalAlpha = Math.min(.8,t*5,4-t);
    ctx.beginPath();
    ctx.moveTo(dx-span,dy+wing);
    ctx.quadraticCurveTo(dx-span*.26,dy-3,dx,dy);
    ctx.quadraticCurveTo(dx+span*.26,dy-3,dx+span,dy+wing);
    ctx.quadraticCurveTo(dx+span*.25,dy-.5,dx,dy+3);
    ctx.quadraticCurveTo(dx-span*.25,dy-.5,dx-span,dy+wing);
    ctx.fill();
  }
}

const fireworks = [
  [481, 169, 112, '#ffac74'],
  [1200, 124, 99, '#ff86aa'],
  [1027, 88, 56, '#fecf77'],
  [670, 111, 64, '#87edff'],
  [1491, 113, 71, '#ffd77d'],
] as const;

function burst(ctx: CanvasRenderingContext2D, age: number, x: number, y: number, size: number, color: string) {
  if (age < 0 || age >= 2.3) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0,0,0,0,0,size);
  glow.addColorStop(0, color);
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.globalAlpha = .45 * Math.exp(-1.8 * age);
  ctx.fillRect(-size,-size,size*2,size*2);
  ctx.lineCap = 'round';
  for (let i = 0; i < 96; i++) {
    const angle = i * 2.4;
    const speed = size * (.68 + .34 * Math.sin(i * 17));
    const u = speed * Math.cos(angle), v = speed * Math.sin(angle);
    const life = 1.75 + .52 * Math.cos(i * 5);
    if (age >= life) continue;
    for (let j = 0; j < 4; j++) {
      const a = Math.max(0, age - j * .065);
      const b = Math.max(0, a - .065);
      const head = 1 - Math.exp(-2.3 * a);
      const tail = 1 - Math.exp(-2.3 * b);
      ctx.beginPath();
      ctx.moveTo(u * tail, v * tail + 21*b*b);
      ctx.lineTo(u * head, v * head + 21*a*a);
      ctx.lineWidth = j ? 1.45 : 2.5;
      ctx.strokeStyle = !j && i%4 === 0 ? '#fffbd8' : color;
      ctx.globalAlpha = Math.min(1, (life-age)*1.5) * (1-j*.24);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function windowSeat(office: HTMLElement, wish: () => void, soundtrack: () => string) {
  const panel = document.querySelector<HTMLDialogElement>('#window')!;
  const pan = panel.querySelector<HTMLElement>('.panorama')!;
  const canvas = document.querySelector<HTMLCanvasElement>('#sky')!;
  const ctx = canvas.getContext('2d')!;
  const quiet = document.querySelector<HTMLButtonElement>('#quiet')!;
  const share = document.querySelector<HTMLButtonElement>('#share-seat')!;
  const result = panel.querySelector<HTMLElement>('.share-result')!;
  const status = document.getElementById('share-status')!;
  const url = document.querySelector<HTMLInputElement>('#seat-url')!;
  let timer: number;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const drops = Array.from({length: 530}, () => ({
    x: Math.random() * 1700, y: Math.random() * 1020, depth: .35 + .65 * Math.random(),
  }));
  const taps: {x: number; y: number; time: number}[] = [];
  let request = 0;
  let last = 0;
  let visited = false;
  function draw(now: number) {
    if (!panel.open) return;
    const moving = office.dataset.light !== 'day' || ['rain','snow'].includes(office.dataset.weather!) || taps.length;
    if (moving && !reduced.matches) {
      request = requestAnimationFrame(draw);
      if (now - last < 32) return;
    }
    last = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    while (taps.length && now - taps[0].time > 4500) taps.shift();
    paint(ctx, office.dataset.light!, office.dataset.weather!, reduced.matches ? 0 : now / 1000, true);
  }
  function paint(ctx: CanvasRenderingContext2D, phase: string, sky: string, t: number, live: boolean) {
    ctx.save();
    if (phase === 'night') {
      ctx.fillStyle = '#ff6554';
      lights.forEach(([x,y],i) => {
        ctx.globalAlpha = Math.max(0, Math.sin(3*t + i)) ** 4;
        ctx.beginPath();
        ctx.arc(x,y,3,0,2*Math.PI);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    if (sky === 'rain' || sky === 'snow') {
      const rain = sky === 'rain';
      ctx.fillStyle = ctx.strokeStyle = '#f1f9ff';
      for (const p of drops) {
        const y = (p.y + t * (rain ? 1170 : 76) * p.depth) % 1020 - 40;
        const x = rain ? (p.x + 1700 - .23 * y) % 1700 : p.x + 25 * Math.sin(y/65 + p.x) - 15;
        ctx.globalAlpha = p.depth * (rain ? .55 : .9);
        ctx.beginPath();
        if (rain) {
          ctx.lineWidth = 1.7 * p.depth;
          ctx.moveTo(x,y);
          ctx.lineTo(x-6*p.depth,y+26*p.depth);
          ctx.stroke();
        } else {
          ctx.arc(x,y,3*p.depth,0,Math.PI*2);
          ctx.fill();
        }
      }
    } else if (phase !== 'day') {
      ctx.fillStyle = '#ffeb8d';
      for (const p of drops.slice(0,38)) {
        ctx.globalAlpha = .88 * Math.max(0,Math.sin(t * p.depth * 2 + p.x)) ** 2;
        ctx.beginPath();
        ctx.arc(p.x + 21 * Math.cos(t * .6+p.y), 625 + p.y*.22 + 14 * Math.sin(t+p.x), 3*p.depth, 0, Math.PI*2);
        ctx.fill();
      }
    }
    if (sky === 'fireworks') {
      fireworks.forEach(([x,y,size,color],i) => {
        const age = live && !reduced.matches ? (t + i * 2.18) % 5.4 : .52 + (i%3) * .26;
        burst(ctx, age, x, y, size, color);
      });
    }
    if (live && !reduced.matches) taps.forEach(s => {
      const age = t - s.time / 1000;
      if (phase !== 'night') {
        flock(ctx,s.x,s.y,age);
        return;
      }
      if (sky === 'fireworks') {
        burst(ctx,age,s.x,Math.min(s.y,220),85,'#ffce73');
        return;
      }
      const f = age / 1.25;
      if (f < 0 || f > 1) return;
      const x = s.x - 350*f, y = s.y + 120*f;
      ctx.globalAlpha = Math.sin(f * Math.PI);
      const beam = ctx.createLinearGradient(x,y,x+170,y-58);
      beam.addColorStop(0, '#fffdd8');
      beam.addColorStop(1, '#fffcd300');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x,y-2.6);
      ctx.lineTo(x+170,y-58);
      ctx.lineTo(x,y+2.6);
      ctx.fill();
    });
    ctx.restore();
  }
  async function picture(phase: string, sky: string) {
    const scene = document.querySelector<HTMLImageElement>(`[data-view="${phase}"]`)!;
    scene.loading = 'eager';
    await scene.decode();
    const frame = document.createElement('canvas');
    frame.width = canvas.width;
    frame.height = canvas.height;
    const print = frame.getContext('2d')!;
    print.filter = getComputedStyle(scene).getPropertyValue('--' + sky).trim() || 'none';
    print.drawImage(scene,0,0,canvas.width,canvas.height);
    print.filter = 'none';
    paint(print,phase,sky,0,false);
    return frame;
  }
  function shoot(x: number,y: number) {
    if (office.dataset.light === 'night') wish();
    if (!reduced.matches && taps.length < 8) {
      taps.push({x, y: Math.min(y, 195), time: performance.now()});
      refresh();
    }
  }
  pan.onclick = event => {
    const r = canvas.getBoundingClientRect();
    shoot((event.clientX - r.left) * canvas.width/r.width, (event.clientY-r.top) * canvas.height/r.height);
  };
  pan.onkeydown = e => {
    if (e.key === 'Enter') shoot((pan.scrollLeft + pan.clientWidth/2) * canvas.width/pan.scrollWidth, 155);
  };
  share.onclick = async () => {
    const link = new URL(location.pathname, location.origin);
    link.hash = `window/${office.dataset.light}-${office.dataset.weather}-${soundtrack()}`;
    clearTimeout(timer);
    url.hidden = true;
    try {
      await navigator.clipboard.writeText(link.href);
      result.hidden = false;
      status.textContent = 'View and music link copied';
      timer = window.setTimeout(() => { result.hidden = true; }, 2600);
    } catch {
      result.hidden = false;
      status.textContent = 'Copy this view and music link';
      url.value = link.href;
      url.hidden = false;
      url.select();
    }
  };
  url.onblur = () => { result.hidden = true; };
  function hide(hidden: boolean) {
    result.hidden = true;
    share.inert = hidden;
    const center = (pan.scrollLeft + pan.clientWidth / 2) / pan.scrollWidth;
    panel.classList.toggle('quiet-view',hidden);
    pan.scrollLeft = center * pan.scrollWidth - pan.clientWidth / 2;
    const label = hidden ? 'Show controls' : 'Hide controls';
    quiet.title = label;
    quiet.setAttribute('aria-label', label);
    panel.querySelector<HTMLElement>('.seat-bottom')!.inert = hidden;
    panel.querySelector<HTMLElement>('.leave')!.inert = hidden;
    panel.querySelector<HTMLElement>('#shutter')!.inert = hidden;
  }
  quiet.onclick = () => hide(!panel.classList.contains('quiet-view'));
  panel.querySelector<HTMLElement>('.leave')!.onclick = () => panel.close();
  function refresh() {
    if (!panel.open) return;
    cancelAnimationFrame(request);
    request = requestAnimationFrame(draw);
  }
  new MutationObserver(() => { taps.length = 0; refresh(); }).observe(office, { attributeFilter: ['data-light','data-weather'] });
  reduced.addEventListener('change', refresh);
  panel.addEventListener('close', () => { if (!panel.open) cancelAnimationFrame(request); });
  function enter(resume: boolean) {
    hide(false);
    if (!resume || !visited) {
      visited = true;
      // Center the downtown towers and station even on a narrow phone.
      pan.scrollLeft = pan.scrollWidth * (765 / canvas.width) - pan.clientWidth / 2;
      pan.scrollTop = (pan.scrollHeight - pan.clientHeight) * .45;
    }
    refresh();
  }
  return { enter, picture };
}
