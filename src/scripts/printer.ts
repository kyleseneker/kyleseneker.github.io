import { models, pitch, spools, thickness } from '../data/prints';

export function printer(office: HTMLElement, reveal: () => void) {
  const panel = office.querySelector<HTMLDialogElement>('#printer')!;
  const designs = [...panel.querySelectorAll<HTMLButtonElement>('[data-design]')];
  const reels = [...panel.querySelectorAll<HTMLButtonElement>('[data-spool]')];
  const start = panel.querySelector<HTMLButtonElement>('#print-start')!;
  const download = panel.querySelector<HTMLAnchorElement>('#print-download')!;
  const report = document.getElementById('print-report')!;
  const job = document.getElementById('p1-job')!;
  const shelf = office.querySelector<SVGGElement>('#shelf-print')!;
  const head = document.getElementById('p1-head')!;
  const bed = document.getElementById('p1-bed')!;
  const layers = document.getElementById('p1-layers')!;
  const remove = document.getElementById('print-remove')!;
  const key = 'kyle.print';
  let model = models[0];
  let reel = spools[0];
  let saved = '';
  let frame: number | undefined;

  try {
    const [id, color] = (localStorage.getItem(key) ?? '').split('/');
    const item = models.find(item => item.id === id);
    const thread = spools.find(item => item.name === color);
    if (item && thread) {
      model = item;
      reel = thread;
      display();
    }
  } catch { /* Session only. */ }

  function display() {
    saved = model.id + '/' + reel.name;
    document.getElementById('p1-souvenir')!.setAttribute('href', '#p1-' + model.id);
    shelf.style.color = reel.color;
    shelf.setAttribute('visibility', 'visible');
    office.classList.add('printed');
  }

  function preview() {
    const placed = saved === model.id + '/' + reel.name;
    designs.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.design === model.id)));
    reels.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.spool === reel.name)));
    for (const button of [...designs, ...reels]) button.disabled = false;
    panel.style.setProperty('--pla', reel.color);
    panel.style.setProperty('--progress', placed ? '100%' : '0%');
    job.setAttribute('href', '#p1-' + model.id);
    layers.setAttribute('y', '-120');
    job.style.color = reel.color;
    document.getElementById('model-note')!.textContent = model.note;
    document.getElementById('filament-name')!.textContent = reel.name;
    download.href = '/prints/' + model.id + '.stl';
    download.download = 'kyle-' + model.id + '.stl';
    download.title = 'Flat back down · Dimensions in millimeters';
    start.textContent = placed ? 'See on shelf' : 'Start print';
    report.textContent = placed ? 'On the shelf' :
      [model.rows[0].length * pitch, model.rows.length * pitch, thickness].join(' × ') + ' mm';
    remove.hidden = !placed;
  }

  function finish() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    head.setAttribute('transform', 'translate(274)');
    bed.setAttribute('transform', 'translate(194 335)');
    office.classList.remove('printing');
    display();
    try { localStorage.setItem(key, saved); } catch { /* Session only. */ }
    preview();
  }

  function print() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    for (const button of [...designs, ...reels]) button.disabled = true;
    start.textContent = 'Finish now';
    report.textContent = 'Printing ' + model.title + '…';
    office.classList.add('printing');
    const begin = performance.now();
    const height = model.rows.length * pitch;
    const last = model.rows.length - 1;
    function step(now: number) {
      const elapsed = Math.max(0, now - begin);
      if (elapsed >= 5100) return finish();
      const fraction = Math.min(1, elapsed / 4500);
      // On a P1S the bed moves down and the nozzle stays at the same height.
      const row = model.rows[Math.max(0, last - Math.floor(model.rows.length * fraction))];
      const sweep = (1 - Math.cos(elapsed * Math.PI / 180)) / 2;
      const x = row.indexOf('#') + sweep * (row.lastIndexOf('#') - row.indexOf('#'));
      const park = Math.max(0, (elapsed - 4500) / 600);
      const y = 158 + height * fraction;
      layers.setAttribute('y', String(-height * fraction));
      bed.setAttribute('transform', `translate(194 ${y + (335-y)*park})`);
      head.setAttribute('transform', `translate(${194 + (x - (row.length-1)/2)*pitch*(1-park) + 80*park})`);
      panel.style.setProperty('--progress', Math.floor(fraction * 100) + '%');
      frame = requestAnimationFrame(step);
    }
    step(begin);
  }

  designs.forEach((button, i) => button.onclick = () => { model = models[i]; preview(); });
  reels.forEach((button, i) => button.onclick = () => { reel = spools[i]; preview(); });
  start.onclick = () => {
    if (frame !== undefined) finish();
    else if (saved === model.id + '/' + reel.name) reveal();
    else print();
  };
  remove.onclick = () => {
    saved = '';
    shelf.setAttribute('visibility', 'hidden');
    office.classList.remove('printed');
    try { localStorage.removeItem(key); } catch { /* Session only. */ }
    preview();
    start.focus();
  };
  preview();
}
