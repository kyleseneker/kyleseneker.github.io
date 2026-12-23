import { roomCalendar } from '../data/room';
import type { Effect } from './share';
type Sky = Exclude<Effect, 'fireworks'>;

const zone = 'America/Chicago';
const hour = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', hourCycle: 'h23' });
const summary: Record<Sky,string> = { clear: 'Clear', cloud: 'Cloudy', snow: 'Snow', rain: 'Rain' };

function skyFor(code: number): Sky {
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 51) return 'rain';
  return code >= 2 ? 'cloud' : 'clear';
}

function precipitation(sky: Effect) {
  const rain = document.getElementById('rainfall')!;
  rain.replaceChildren();
  if (sky !== 'rain' && sky !== 'snow') return;
  const snow = sky === 'snow';
  for (let i = 0; i < 140; i++) {
    const drop = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const x = Math.random() * 560;
    drop.setAttribute('d', `M${x} 0l${snow ? '0 .1' : '-5 18'}`);
    drop.setAttribute('stroke', 'white');
    drop.setAttribute('stroke-width', snow ? '6' : '2');
    drop.setAttribute('stroke-linecap', 'round');
    drop.style.opacity = String(.35 + Math.random() * .6);
    drop.style.animationDuration = (snow ? 4 + Math.random() * 3 : .58 + Math.random() * .3) + 's';
    const progress = Math.random();
    drop.style.animationDelay = -progress * parseFloat(drop.style.animationDuration) + 's';
    drop.style.setProperty('--still-y', progress * 315 + 'px');
    rain.append(drop);
  }
}

export function outside(office: HTMLElement, sunset: () => void, tick: () => void) {
  const lighting = document.getElementById('lighting')!;
  const temperature = document.getElementById('temperature')!;
  const conditions = document.getElementById('local-conditions')!;
  let current: { sky: Sky; degrees: number; day: boolean; sunset: number } | undefined;
  let sky: Effect | 'auto' = 'auto';
  let light = 'auto';

  function render() {
    const now = new Date();
    const { season, lights } = roomCalendar(now);
    if (office.dataset.season !== season) office.dataset.season = season;
    office.classList.toggle('string-lights', lights);
    const h = Number(hour.format(now));
    const isDay = current?.day ?? (h >= 7 && h < 19);
    const toSunset = ((current?.sunset ?? 0) - now.getTime()) / 60_000;
    const dusk = current?.sunset ? toSunset < 45 && toSunset > -20 : h === 18;
    const phase = light === 'auto' ? (dusk ? 'dusk' : isDay ? 'day' : 'night') : light;
    const view = sky === 'auto' ? current?.sky ?? 'clear' : sky;
    if (office.dataset.weather !== view) {
      precipitation(view);
      office.dataset.weather = view;
    }
    if (office.dataset.light !== phase) office.dataset.light = phase;
    document.querySelector<HTMLElement>('[data-sky="fireworks"]')!.hidden = view !== 'fireworks' && document.getElementById('showtime')!.hidden;
    if (phase === 'dusk' && document.querySelector('#window[open]')) sunset();
    lighting.title = phase === 'night' ? 'Switch to day' : 'Switch to night';
    lighting.setAttribute('aria-label', lighting.title);
    tick();
    temperature.textContent = current ? current.degrees + '°F' : '';
    conditions.textContent = current ? `Kansas City now · ${temperature.textContent}${sky === 'auto' ? ' · ' + summary[current.sky] : ''}` : 'Kansas City, Missouri';
    document.querySelectorAll<HTMLElement>('[data-sky]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sky === sky)));
    document.querySelectorAll<HTMLElement>('[data-time]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.time === light)));
  }

  function selectTime(value: string) {
    light = value;
    if (sky === 'fireworks' && light !== 'night') sky = 'clear';
    render();
  }
  lighting.onclick = () => selectTime(office.dataset.light === 'night' ? 'day' : 'night');
  document.querySelectorAll<HTMLElement>('[data-sky]').forEach(b => {
    b.onclick = () => {
      sky = b.dataset.sky as Effect | 'auto';
      if (sky === 'fireworks') light = 'night';
      render();
    };
  });
  document.getElementById('showtime')!.addEventListener('click', () => {
    sky = 'fireworks';
    selectTime('night');
  });
  document.querySelectorAll<HTMLElement>('[data-time]').forEach(b => {
    b.onclick = () => selectTime(b.dataset.time!);
  });

  async function refresh() {
    try {
      const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=39.1&longitude=-94.58&current=temperature_2m,weather_code,is_day&temperature_unit=fahrenheit&daily=sunset&timezone=America%2FChicago&forecast_days=1&timeformat=unixtime', {
        signal: AbortSignal.timeout(6000), referrerPolicy: 'no-referrer',
      });
      if (!res.ok) throw Error();
      const { current: data, daily } = await res.json();
      if (![data.temperature_2m, data.weather_code, data.is_day].every(Number.isFinite)) throw Error();
      current = { sky: skyFor(data.weather_code), degrees: Math.round(data.temperature_2m), day: !!data.is_day, sunset: Number(daily?.sunset?.[0]) * 1000 };
    } catch {
      current = undefined;
    }
    render();
  }

  render();
  document.querySelector('#window')!.addEventListener('toggle', render);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  refresh();
  window.setInterval(render, 15_000);
  window.setInterval(refresh, 15 * 60_000);
  return (phase: string, weather: Effect) => {
    sky = weather;
    selectTime(phase);
  };
}
