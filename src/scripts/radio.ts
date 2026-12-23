import { renderLoop, savedRecord } from './records';
import { encode, familyLoop, type Pattern } from './share';
import { circuit, workbench } from './bench';
import { countAction } from './traffic';
import { dialNumber, stations, songs, rainStation, loopStation as record } from '../data/stations';

export function radio() {
  let office: HTMLElement | undefined;
  let onRecord: (() => void) | undefined;
  let volume = .45;
  let mix: HTMLInputElement | undefined;
  let media: HTMLAudioElement;
  let cue = 0;
  let seek: HTMLInputElement | undefined;
  let loopAudio: Promise<AudioBuffer> | undefined;
  let rainAudio: Promise<AudioBuffer> | undefined;
  let channel = 0;
  let context: AudioContext;
  let gain: GainNode;
  let board: ReturnType<typeof circuit>;
  let effects = new Set<string>();

  let source: AudioBufferSourceNode | undefined;
  let playing = false;
  let failure = '';
  let generation = 0;
  let loaded = -1;
  let repeat = false;
  let fade: GainNode;
  let pattern = savedRecord();
  let startTime = 0;
  let refresh: number;
  let rain: GainNode | undefined;
  let shared = false;

  function rainSound() {
    return rainAudio ??= import('./broadcast').then(studio => studio.rainfall());
  }
  function clock(seconds: number) {
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  function progress() {
    if (!seek || channel >= songs.length) return;
    const song = songs[channel];
    const elapsed = loaded === channel ? Math.floor(media.currentTime) : cue;
    seek.max = String(song.duration);
    seek.value = String(elapsed);
    const text = clock(elapsed) + ' / ' + clock(song.duration);
    seek.setAttribute('aria-valuetext', text);
    document.getElementById('song-time')!.textContent = text;
  }
  async function mixRain() {
    if (!mix || !office) return;
    const wet = office.dataset.weather === 'rain' && channel !== rainStation;
    mix.parentElement!.hidden = !wet;
    if (!context || !playing) return;
    const level = wet && mix.checked ? .32 : 0;
    if (rain) {
      rain.gain.setTargetAtTime(level, context.currentTime, .45);
    } else if (level) {
      const sound = await rainSound().catch(() => { rainAudio = undefined; });
      if (!sound || rain || !playing) return;
      const drops = context.createBufferSource();
      drops.buffer = sound;
      drops.loop = true;
      rain = context.createGain();
      rain.gain.value = 0;
      drops.connect(rain).connect(gain);
      drops.start();
      mixRain();
    }
  }
  function updateVolume() {
    if (gain) gain.gain.setTargetAtTime(failure ? 0 : volume, context.currentTime, .06);
  }
  function show() {
    const name = channel === record && shared
      ? (encode(pattern) === familyLoop ? 'Five of us' : 'Shared loop')
      : stations[channel].name;
    const title = failure ? 'Offline' : playing || channel !== 0 ? name : 'Room radio';
    const bar = document.querySelector<HTMLElement>('.room-bar');
    bar?.classList.toggle('playing', playing);
    bar?.classList.toggle('audible', playing && !failure && volume > 0);
    for (const button of document.querySelectorAll('[data-play]')) {
      button.setAttribute('aria-label', playing ? 'Pause room radio' : 'Play room radio');
    }
    for (const label of document.querySelectorAll('[data-now-playing]')) label.textContent = title;
    const channelLabel = dialNumber(channel) + '  /  ' + name;
    const station = bar?.querySelector('[data-station]');
    if (station) station.textContent = failure ? 'Offline' : channelLabel;
    for (const slider of document.querySelectorAll<HTMLInputElement>('[data-volume]')) {
      slider.value = String(volume * 100);
    }
    for (const input of document.querySelectorAll<HTMLInputElement>('[data-repeat]')) {
      input.checked = repeat;
      input.parentElement!.hidden = channel >= songs.length;
    }
    if (!office || !mix) return;
    for (const preset of office.querySelectorAll<HTMLButtonElement>('[data-preset]')) {
      const index = Number(preset.dataset.preset);
      const current = channel === index;
      const label = current ? name : stations[index].name;
      preset.setAttribute('aria-current', String(current));
      preset.setAttribute('aria-label', (current && playing ? 'Pause ' : 'Play ') + label + ', ' + stations[index].style);
      if (index === record) preset.querySelector('strong')!.textContent = current ? name : stations[index].name;
    }
    office.classList.toggle('playing', playing);
    office.classList.toggle('on-record', channel === record);
    office.classList.toggle('audible', playing && !failure && volume > 0);
    document.getElementById('spin')!.setAttribute('aria-label', playing && channel === record ? 'Pause your loop' : 'Play your loop');
    document.getElementById('station')!.textContent = channelLabel;
    document.getElementById('track')!.hidden = channel >= songs.length;
    if (channel < songs.length) {
      document.getElementById('song-title')!.textContent = songs[channel].title;
      progress();
    }
    document.getElementById('bench-station')!.textContent = failure ? 'Offline' : name;
    document.getElementById('seat-station')!.textContent = failure ? 'Offline' : name;
    office.style.setProperty('--tuning', 5 + channel * 90 / (stations.length - 1) + '%');
    document.getElementById('station-info')!.textContent = failure ? 'Dead air.' : stations[channel].info;
    const repair = document.getElementById('repair-radio')!;
    repair.hidden = !failure;
    repair.textContent = failure + ' →';
    mix.parentElement!.hidden = office.dataset.weather !== 'rain' || channel === rainStation;
  }
  function stopLoop() {
    if (!source) return;
    const now = context.currentTime;
    fade.gain.cancelScheduledValues(now);
    fade.gain.setTargetAtTime(0, now, .018);
    source.stop(now + .1);
    source = undefined;
  }
  function unavailable() {
    stopLoop();
    media?.pause();
    loaded = -1;
    playing = false;
    context?.suspend();
    show();
    for (const info of document.querySelectorAll('#station-info, .room-bar [data-now-playing]')) {
      info.textContent = 'Audio unavailable';
    }
  }
  async function play() {
    const id = ++generation;
    playing = true;
    show();
    try {
      if (!context) {
        context = new AudioContext();
        gain = context.createGain();
        gain.gain.value = 0;
        gain.connect(context.destination);
        board = circuit(context, gain);
        board.adjust(effects);
      }
      updateVolume();
      mixRain();
      if (channel < songs.length) {
        // Keep a single streaming player across Astro swaps. Only the short
        // generated loops need decoded audio buffers in memory.
        stopLoop();
        if (!media) {
          media = new Audio();
          context.createMediaElementSource(media).connect(board.input);
          media.ontimeupdate = progress;
          media.onended = () => {
            if (!playing || channel !== loaded || !media.ended) return;
            tune(channel === songs.length - 1 ? -channel : 1);
          };
          media.onerror = () => {
            if (playing && loaded === channel && channel < songs.length && media.error) unavailable();
          };
        }
        if (channel !== loaded) {
          media.src = songs[channel].url;
          if (cue) media.currentTime = cue;
          cue = 0;
          loaded = channel;
        }
        media.loop = repeat;
        await Promise.all([context.resume(), media.play()]);
        countAction('radio-play');
        return;
      }
      media?.pause();
      await context.resume();
      if (id !== generation || (source && loaded === channel)) return;
      const audio = await (channel === record ? loopAudio ??= renderLoop(pattern) : rainSound());
      if (id !== generation) return;
      const offset = channel === record && source && loaded === -1 ? (context.currentTime - startTime) % audio.duration : 0;
      stopLoop();
      const now = context.currentTime;
      source = context.createBufferSource();
      source.buffer = audio;
      source.loop = true;
      fade = context.createGain();
      fade.gain.setValueAtTime(0, now);
      fade.gain.linearRampToValueAtTime(1, now + .035);
      source.connect(fade).connect(board.input);
      loaded = channel;
      startTime = now - offset;
      source.start(now, offset);
      if (loaded === record && pattern.rows.some(Boolean)) onRecord?.();
    } catch {
      if (id !== generation) return;
      if (channel === record) loopAudio = undefined;
      if (channel === rainStation) rainAudio = undefined;
      unavailable();
    }
  }
  function toggle() {
    if (!playing) return play();
    ++generation;
    media?.pause();
    playing = false;
    context?.suspend();
    show();
  }
  function tune(offset: number) {
    cue = 0;
    channel = (channel + offset + stations.length) % stations.length;
    if (playing) play();
    else show();
  }
  document.addEventListener('input', e => {
    if (!(e.target instanceof HTMLInputElement) || !e.target.hasAttribute('data-volume')) return;
    volume = e.target.valueAsNumber / 100;
    updateVolume();
    show();
  });
  document.addEventListener('change', e => {
    if (!(e.target instanceof HTMLInputElement) || !e.target.hasAttribute('data-repeat')) return;
    repeat = e.target.checked;
    if (media) media.loop = repeat;
    show();
  });
  document.addEventListener('click', e => {
    const button = (e.target as Element).closest<HTMLElement>('[data-play],[data-tune],[data-preset]');
    if (button?.hasAttribute('data-play')) toggle();
    else if (button?.dataset.tune) tune(Number(button.dataset.tune));
    else if (button?.dataset.preset) {
      const index = Number(button.dataset.preset);
      if (channel === index) toggle();
      else {
        cue = 0;
        channel = index;
        play();
      }
    }
  });
  return {
    show,
    connect(room: HTMLElement, found: () => void) {
      office = room;
      onRecord = found;
      workbench(mods => {
        effects = mods;
        board?.adjust(mods);
      });
      mix = room.querySelector<HTMLInputElement>('#mix-rain input')!;
      mix.onchange = mixRain;
      seek = room.querySelector<HTMLInputElement>('#seek')!;
      seek.oninput = () => {
        if (channel === loaded) media.currentTime = seek!.valueAsNumber;
        else cue = seek!.valueAsNumber;
        progress();
      };
      new MutationObserver(mixRain).observe(room, { attributeFilter: ['data-weather'] });
      show();
      mixRain();
    },
    toggle,
    next() {
      tune(1);
      return document.getElementById('station')!.textContent!;
    },
    nextSong() {
      tune(channel + 1 < songs.length ? 1 : -channel);
      return songs[channel].name;
    },
    soundtrack: () => channel === record ? encode(pattern) : stations[channel].key,
    select: (station: number) => tune(station - channel),
    spin() {
      if (channel === record) return toggle();
      cue = 0;
      channel = record;
      return play();
    },
    setRecord(next: Pattern, preview: boolean) {
      pattern = next;
      shared = preview;
      show();
      loopAudio = undefined;
      if (loaded === record) loaded = -1;
      clearTimeout(refresh);
      if (channel !== record || !playing) return;
      ++generation;
      refresh = window.setTimeout(() => { if (playing && channel === record) play(); }, 45);
    },
    position() {
      if (!playing || channel !== record || !source?.buffer) return -1;
      return Math.floor((context.currentTime - startTime) * 8 / source.buffer.duration) % 8;
    },
    offline(value: string) {
      failure = value;
      updateVolume();
      show();
    },
  };
}

export const music = radio();
