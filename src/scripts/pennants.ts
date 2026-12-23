import { teamFor, teams } from '../data/pennants';

export function pennants(office: HTMLElement, show: (message: string) => void) {
  const key = 'kyle.pennant';
  const wall = office.querySelector<SVGUseElement>('#kc-flag')!;
  const button = office.querySelector<HTMLButtonElement>('[data-object="gameday"]')!;
  const panel = office.querySelector<HTMLDialogElement>('#gameday')!;
  const options = panel.querySelectorAll<HTMLButtonElement>('[data-team]');
  const choice = panel.querySelector<HTMLElement>('#fan-choice')!;
  const pin = panel.querySelector<HTMLButtonElement>('#pin-team')!;
  let saved = 'daily';
  try {
    const prior = localStorage.getItem(key);
    if (prior && teams.some(team => team.id === prior)) saved = prior;
  } catch { /* Session only. */ }
  let draft = saved;
  let displayed: string | undefined;

  function hang() {
    const team = teamFor(saved);
    if (displayed === team.id) return team;
    displayed = team.id;
    wall.setAttribute('href', '#pennant-' + team.id);
    button.setAttribute('aria-label', `Game day. KU and ${team.name} pennants. Change the KC team`);
    return team;
  }

  function describe() {
    const caption = (draft === 'daily' ? 'Today · ' : 'KU + ') + teamFor(draft).name;
    if (choice.textContent !== caption) choice.textContent = caption;
  }

  function preview(id: string) {
    draft = id;
    for (const option of options) option.setAttribute('aria-pressed', String(option.dataset.team === id));
    describe();
    pin.textContent = id === 'daily' ? 'Rotate daily' : 'Hang it up';
  }

  for (const option of options) option.onclick = () => preview(option.dataset.team!);
  pin.onclick = () => {
    saved = draft;
    try { localStorage.setItem(key, saved); } catch { /* Session only. */ }
    show(hang().cheer);
  };
  function tick() {
    if (saved === 'daily') hang();
    if (panel.open && draft === 'daily') describe();
  }
  hang();
  return { tick, open: () => preview(saved) };
}
