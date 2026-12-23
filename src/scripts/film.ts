function ramp(t: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (t - start) / (end - start)));
}

function ease(t: number, start: number, end: number) {
  const f = ramp(t, start, end);
  return f * f * (3 - 2 * f);
}

export function flight(t: number) {
  const launch = ramp(t, 3.2, 5.5) ** 2;
  const land = ease(t, 9.8, 12.5);
  const drift = launch * (1 - land);
  const throttle = ease(t, 3, 3.5) * (1 - ease(t, 11.9, 12.5));
  const rumble = throttle * (1 - launch);
  return {
    x: 400 - 136 * ease(t, 7.6, 11.7) + 60 * drift * Math.sin(t * 1.3) + 3 * rumble * Math.sin(t * 42),
    y: 276 - 102 * drift + 16 * drift * Math.cos(t * 2.1),
    tilt: 10 * drift * Math.cos(t * 1.3) - 6 * Math.sin(Math.PI * ease(t, 7.6, 11.7)),
    flame: throttle * (1 + .14 * Math.sin(30 * t)),
    ground: launch * 550,
    stars: 600 * ease(t, 3.2, 12.5),
    planet: 535 - 432 * ease(t, 5.1, 10.2),
    moon: 220 * (1 - ease(t, 9, 12)),
    friend: 475 - 166 * ease(t, 12.8, 13.7),
    heart: ease(t, 14, 14.6),
    eyes: Math.min(1, 10 * Math.min(Math.abs(t - 1.8), Math.abs(t - 6), Math.abs(t - 12.5), Math.abs(t - 14.8))),
  };
}

export function movieNight() {
  const film = document.querySelector<HTMLDialogElement>('#film')!;
  const roll = film.querySelector<HTMLButtonElement>('#roll')!;
  const seek = film.querySelector<HTMLInputElement>('#playhead')!;
  const time = document.getElementById('runtime')!;
  const projector = document.getElementById('projector')!;
  const rackLink = projector.textContent;
  const countdown = document.getElementById('countdown')!;
  const duration = Number(seek.max);
  let position = 0;
  let running = false;
  let failure = '';
  let frame: number;
  let last: number;

  function move(id: string, transform: string) {
    document.getElementById(id)!.setAttribute('transform', transform);
  }

  function paint() {
    const f = flight(position);
    move('box-rocket', `translate(${f.x} ${f.y}) rotate(${f.tilt})`);
    move('cat-eyes', `translate(0 -43) scale(1 ${f.eyes}) translate(0 43)`);
    move('plume', `translate(0 65) scale(1 ${f.flame}) translate(0 -65)`);
    move('launchpad', `translate(0 ${f.ground})`);
    move('starlight', `translate(0 ${f.stars})`);
    move('planet', `translate(650 ${f.planet})`);
    move('moon-ground', `translate(0 ${f.moon})`);
    move('moon-friend', `translate(554 ${f.friend})`);
    move('reunion', `translate(415 ${186 - f.heart * 24}) scale(${f.heart})`);
    const digit = position < 3 ? String(Math.ceil(3 - position)) : '';
    if (countdown.textContent !== digit) countdown.textContent = digit;
    seek.valueAsNumber = position;
    const clock = '0:' + String(Math.floor(position)).padStart(2, '0') + ' / 0:' + duration;
    if (clock !== time.textContent) time.textContent = clock;
  }

  function tick(now: number) {
    if (!film.open) return play(false);
    position = Math.min(duration, position + Math.max(0, Math.min(.1, (now - last) / 1000)));
    last = now;
    paint();
    if (position === duration) play(false);
    else frame = requestAnimationFrame(tick);
  }

  function play(start: boolean) {
    cancelAnimationFrame(frame);
    running = start && !failure;
    if (running) {
      if (position === duration) position = 0;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    roll.textContent = running ? 'Pause' : position === duration ? 'Replay' : 'Play';
  }

  roll.onclick = () => play(!running);
  seek.oninput = () => {
    position = seek.valueAsNumber;
    paint();
    if (!running || position === duration) play(false);
  };
  film.addEventListener('close', () => { if (!film.open) play(false); });
  return {
    enter(withSoundtrack: boolean) {
      if (withSoundtrack) position = 0;
      paint();
      play(withSoundtrack || (position < duration && !matchMedia('(prefers-reduced-motion: reduce)').matches));
    },
    connection(reason: string) {
      failure = reason ? `Buffering. ${reason} →` : '';
      if (failure) play(false);
      projector.textContent = failure || rackLink;
      roll.disabled = seek.disabled = !!failure;
    },
  };
}
