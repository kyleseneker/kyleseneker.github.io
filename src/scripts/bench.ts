// Route the station through the board before the master volume. The weather mix stays dry.
export function circuit(context: AudioContext, output: AudioNode) {
  const bass = context.createBiquadFilter();
  bass.type = 'lowshelf';
  bass.frequency.value = 280;
  const high = context.createBiquadFilter();
  const low = context.createBiquadFilter();
  high.type = 'highpass';
  low.type = 'lowpass';
  high.Q.value = low.Q.value = -3;
  high.frequency.value = 0;
  low.frequency.value = context.sampleRate / 2;
  bass.connect(high).connect(low).connect(output);

  const delay = context.createDelay();
  delay.delayTime.value = .31;
  const echo = context.createGain();
  echo.gain.value = 0;
  const feedback = context.createGain();
  feedback.gain.value = .36;
  low.connect(delay).connect(feedback).connect(delay);
  delay.connect(echo).connect(output);

  return {
    input: bass,
    adjust(mods: Set<string>) {
      const now = context.currentTime;
      bass.gain.setTargetAtTime(mods.has('bass') ? 8 : 0, now, .025);
      echo.gain.setTargetAtTime(mods.has('echo') ? .46 : 0, now, .025);
      const narrow = mods.has('filter');
      high.frequency.setTargetAtTime(narrow ? 370 : 0, now, .025);
      low.frequency.setTargetAtTime(narrow ? 1500 : context.sampleRate / 2, now, .025);
    },
  };
}

export function workbench(adjust: (mods: Set<string>) => void) {
  const cover = document.getElementById('backplate')!;
  const board = document.getElementById('board')!;
  const screws = [...cover.querySelectorAll<HTMLButtonElement>('[data-screw]')];
  const foot = document.getElementById('foot')!;
  const last = screws[screws.length - 1];
  last.hidden = true;
  const chips = [...board.querySelectorAll<HTMLButtonElement>('[data-fx]')];
  const hint = document.getElementById('bench-hint')!;
  const intro = hint.textContent;
  const reset = document.getElementById('reassemble')!;
  const link = document.getElementById('open-radio')!;
  const mods = new Set<string>();
  foot.onclick = () => {
    foot.hidden = true;
    last.hidden = reset.hidden = false;
    hint.textContent = 'There’s the fourth screw.';
    last.focus({ preventScroll: true });
  };
  for (const screw of screws) {
    screw.onclick = () => {
      screw.disabled = true;
      reset.hidden = false;
      const left = screws.filter(s => !s.disabled);
      if (left.length) {
        hint.textContent = left.length === 1 && last.hidden ? 'Try peeling up the rubber foot.' :
          left.length === 1 ? 'One more screw.' : left.length + ' screws left.';
        (left[0].hidden ? foot : left[0]).focus({ preventScroll: true });
        return;
      }
      cover.hidden = true;
      board.hidden = false;
      chips[0].focus({ preventScroll: true });
      link.textContent = 'Back to the workbench →';
      hint.textContent = 'Press play, then switch on a chip to hear what it does.';
    };
  }
  for (const chip of chips) {
    chip.onclick = () => {
      const key = chip.dataset.fx!;
      if (mods.has(key)) mods.delete(key);
      else mods.add(key);
      chip.setAttribute('aria-pressed', String(mods.has(key)));
      adjust(mods);
      hint.textContent = mods.size === 3 ? 'All three effects are on.' :
        mods.size ? 'You can combine effects. Your saved loop won’t change.' : 'Back to the factory sound.';
    };
  }
  reset.onclick = () => {
    mods.clear();
    adjust(mods);
    for (const chip of chips) chip.setAttribute('aria-pressed','false');
    for (const screw of screws) screw.disabled = false;
    last.hidden = true;
    foot.hidden = false;
    board.hidden = reset.hidden = true;
    cover.hidden = false;
    hint.textContent = intro;
    link.textContent = 'Take it apart →';
    screws[0].focus({ preventScroll: true });
  };
}
