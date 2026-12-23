import { center, powered, puzzle, puzzleWeek, rotate, size, total } from './wires';

const key = 'kyle.power-lines';
const label = new Intl.DateTimeFormat('en-US',{timeZone:'UTC', month:'long',day:'numeric'});
const weekday = new Intl.DateTimeFormat('en-US',{timeZone:'UTC', weekday:'short'});

interface Progress { board: number[]; solved: boolean }

export function powerLines(reward: () => void) {
  const panel = document.getElementById('wires')!;
  const tiles = [...panel.querySelectorAll<HTMLButtonElement>('.board button')];
  const titles = ['up','right','down','left'];
  const hint = document.querySelector<HTMLButtonElement>('#nudge')!;
  const days = [...panel.querySelectorAll<HTMLButtonElement>('.puzzle-week button')];
  const count = document.getElementById('week-count')!;
  const history = new Map<string, Progress>();
  let week = puzzleWeek(new Date());
  function restoreWeek() {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
      for (const day of week) {
        const entry = saved?.week?.[day];
        const cells = entry?.board;
        if (Array.isArray(cells) && cells.length === total && cells.every(v => Number.isInteger(v) && v > 0 && v < 16)) {
          history.set(day, {board: cells, solved: entry.solved === true || powered(cells).size === total});
        }
      }
    } catch { /* Start fresh. */ }
  }
  const next = document.getElementById('another')!;
  const message = document.getElementById('connection')!;
  const date = document.getElementById('circuit-date')!;
  let stamp = '';
  let setup: ReturnType<typeof puzzle>;
  let board: number[];
  let solved = false;

  function display(suggestion = -1) {
    const on = powered(board);
    solved = on.size === total;
    tiles.forEach((b,i) => {
      const paths = b.querySelectorAll<SVGPathElement>('.wire path');
      const exits = titles.filter((_,d) => board[i] & (1 << d));
      paths.forEach((path,d) => path.style.display = board[i] & (1 << d) ? '' : 'none');
      b.classList.toggle('lit',on.has(i));
      b.classList.toggle('nudged',i === suggestion);
      const location = i === center ? 'Power source' : 'Row ' + (1+Math.floor(i/size)) + ', column ' + (i%size+1);
      b.setAttribute('aria-label',`${location}, ${on.has(i)?'lit':'off'}, ${exits.join(' and ')}`);
      b.setAttribute('aria-disabled',String(solved));
    });
    panel.style.setProperty('--lit',String(on.size / total));
    panel.classList.toggle('solved',solved);
    hint.disabled = solved;
    next.textContent = stamp ? 'Free play' : 'New board';
    message.textContent = solved ? 'KC’s back. The porch lights are on.' : suggestion !== -1 ? 'Try turning the outlined tile.' : 'Turn the tiles to light up the city.';
    document.getElementById('lit')!.textContent = on.size + ' / ' + total;
    if (stamp) {
      history.set(stamp, { board, solved: solved || !!history.get(stamp)?.solved });
      try { localStorage.setItem(key, JSON.stringify({week: Object.fromEntries(history)})); } catch { /* Session only. */ }
      if (solved) reward();
    }
    const complete = week.filter(day => history.get(day)?.solved).length;
    count.textContent = complete === 7 ? 'All seven lit!' : complete + ' / 7 lit';
    days.forEach((button,i) => {
      const day = week[i];
      const done = !!history.get(day)?.solved;
      const name = label.format(Date.parse(day));
      const today = day === week.at(-1);
      button.setAttribute('aria-label', (today ? 'Today, ' : '') + name + (done ? ', solved' : ''));
      button.setAttribute('aria-pressed', String(day === stamp));
      button.classList.toggle('complete', done);
      button.querySelector('span')!.textContent = weekday.format(Date.parse(day)).slice(0, 2);
      button.querySelector('b')!.textContent = done ? '✓' : day.slice(-2);
    });
  }

  function start(day: string) {
    stamp = day;
    setup = puzzle(day ? Number(day.replaceAll('-','')) : Math.floor(Math.random()*1e9));
    board = [...(history.get(day)?.board ?? setup.start)];
    const prefix = day === week.at(-1) ? 'Today' : 'Daily';
    date.textContent = day ? prefix + ' · ' + label.format(Date.parse(day)) : 'Free play';
    display();
  }
  days.forEach((button,i) => button.onclick = () => start(week[i]));
  tiles.forEach((b,i) => {
    b.onclick = () => {
      if (solved) return;
      board[i] = rotate(board[i]);
      const wire = b.querySelector<SVGGElement>('.wire')!;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        wire.animate([{transform:'rotate(-90deg)'},{transform:'rotate(0deg)'}],{duration:150,easing:'ease-out'});
      }
      display();
    };
    b.onfocus = () => tiles.forEach(tile => tile.tabIndex = tile === b ? 0 : -1);
    b.onkeydown = e => {
      const delta = { ArrowUp:-size,ArrowDown:size,ArrowLeft:-1,ArrowRight:1 }[e.key];
      if (!delta) return;
      e.preventDefault();
      tiles[(i + delta + total)%total].focus();
    };
  });
  hint.onclick = () => {
    const lit = powered(board);
    const wrong = (v: number,i: number) => v !== setup.solution[i];
    let index = board.findIndex((v,i) => lit.has(i) && wrong(v,i));
    if (index === -1) index = board.findIndex(wrong);
    display(index);
    tiles[index]?.focus();
  };
  next.onclick = () => start('');
  document.getElementById('rewind')!.onclick = () => { board = [...setup.start]; display(); };
  return () => {
    const current = puzzleWeek(new Date());
    if (!board || current.at(-1) !== week.at(-1)) {
      week = current;
      restoreWeek();
      for (const day of history.keys()) if (!week.includes(day)) history.delete(day);
      start(week.at(-1)!);
    }
  };
}
