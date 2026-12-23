const rate = 24000;

export function rainfall() {
  const length = 12;
  const studio = new OfflineAudioContext(2, rate * length, rate);
  const noise = studio.createBuffer(1, studio.length, rate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const hiss = studio.createBufferSource();
  hiss.buffer = noise;
  const filter = studio.createBiquadFilter();
  filter.frequency.value = 1900;
  const level = studio.createGain();
  const volume = .19;
  level.gain.setValueAtTime(0, 0);
  level.gain.linearRampToValueAtTime(volume, .003);
  level.gain.setValueAtTime(volume, length - .003);
  level.gain.linearRampToValueAtTime(0, length);
  hiss.connect(filter).connect(level).connect(studio.destination);
  hiss.start();
  for (let i = 0; i < 550; i++) {
    const at = Math.random() * (length - .15);
    const ping = studio.createOscillator();
    const gain = studio.createGain();
    ping.frequency.setValueAtTime(400 + Math.random() * 1800, at);
    ping.frequency.exponentialRampToValueAtTime(2500, at + .07);
    gain.gain.setValueAtTime(.01 + Math.random() * .018, at);
    gain.gain.exponentialRampToValueAtTime(.00001, at + .08);
    ping.connect(gain).connect(studio.destination);
    ping.start(at);
    ping.stop(at + .1);
  }
  return studio.startRendering();
}
