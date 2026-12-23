import { roomCalendar } from '../data/room';

export function notes(panel: HTMLDialogElement) {
  const sheets = [...panel.querySelectorAll<HTMLElement>('[data-note]')];
  const count = panel.querySelector<HTMLElement>('[data-count]')!;
  let day: number;
  let page = 0;
  function turn(index: number) {
    page = (index + sheets.length) % sheets.length;
    sheets.forEach((sheet,i) => sheet.setAttribute('aria-hidden', String(i !== page)));
    count.textContent = (page + 1) + ' / ' + sheets.length;
  }
  for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-turn]')) {
    button.onclick = () => {
      turn(page + Number(button.dataset.turn));
      if (location.hash.split('/')[0] === '#' + panel.id) {
        history.replaceState(history.state, '', '#' + panel.id + '/' + sheets[page].dataset.note);
      }
    };
  }
  return (sketch?: string) => {
    const today = roomCalendar(new Date()).day;
    const linked = sheets.findIndex(sheet => sheet.dataset.note === sketch);
    if (linked >= 0) turn(linked);
    else if (day !== today) turn(today);
    day = today;
  };
}
