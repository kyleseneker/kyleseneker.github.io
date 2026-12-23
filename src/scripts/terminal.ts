import { petNames } from '../data/room';
import type { rackControls } from './rack';

// This is a room remote. Only the actions below can run.
export function terminal(office: HTMLElement, open: (id: string) => void, rain: () => void, cycle: () => string, rack: ReturnType<typeof rackControls>) {
  const panel = document.querySelector<HTMLDialogElement>('#terminal')!;
  const log = panel.querySelector<HTMLElement>('.history')!;
  const input = panel.querySelector<HTMLInputElement>('#command')!;
  const apps = new Map([
    ['print','printer'], ['printer','printer'], ['p1s','printer'],
    ['shelf','shelf'], ['books','shelf'], ['ku','gameday'], ['gameday','gameday'], ['rules','rules'], ['automate','rules'], ['rack','lab'], ['desktop','computer'], ['writing','writing'], ['notebook','writing'], ['projects','projects'], ['stickers','stickers'], ['radio','radio'],
    ['window','window'], ['kc','window'], ['play','wires'], ['beats','records'], ['draw','pixels'],
    ['kyle','about'], ['about','about'], ['welp','goodbye'], ['goodbye','goodbye'], ['bench','bench'], ['explore','explore'],
    ['office','studio'], ['lab','homelab'], ['homelab','homelab'], ['work','work'], ['scope','scope'], ['film','film'],
  ]);
  const history: string[] = [];
  let index = 0;
  function print(text: string, prompt = false) {
    const line = document.createElement('div');
    if (prompt) line.className = 'prompt';
    line.textContent = text;
    log.append(line);
    if (log.childElementCount > 80) log.firstElementChild!.remove();
    log.scrollTop = log.scrollHeight;
  }
  function run(raw: string) {
    const command = raw.trim().toLowerCase();
    if (!command) return;
    input.value = '';
    history.push(command);
    if (history.length > 30) history.shift();
    index = history.length;
    print(command,true);
    const app = apps.get(command.replace(/^(cd |open )/, '').replace(/\/$/, ''));
    if (app) return open(app);
    switch (command) {
      case 'status': return print(rack.diagnostics());
      case 'help': return print('kyle    about me\nwork    career and résumé\ngameday   pin a KC pennant\nshelf   browse the books\nprint   make a souvenir\nprojects  side projects\nwriting   open my notebook\nlab     head to the homelab\nstatus  check the closet\nrules   automate the office\nrack    flip the switches\noffice  back to the office\nfilm    One Small Box\nscope   match the signal\nexplore search the site\nbench   take the radio apart\nwelp    attempt a Midwestern goodbye\npets    check on the cats and dogs\nrgb     cycle the PC lights\nplay    launch Power lines\nrain    rainy night in KC\nbeats   make a loop\ndraw    paint the desktop\nclear   clear the screen\nexit    back to the room');
      case 'ls': return print('desktop/  projects/  writing/  radio/  stickers/  window/  lab/\nTry cd radio');
      case 'pwd': return print('/home/guest/' + room());
      case 'whoami': return print(rack.blackouts() ? 'guest · under investigation' : 'guest · audio privileges');
      case 'cat': return print(' /\\_/\\\n( o.o )   ' + (rack.blackouts()
        ? `exhibit A\n\nblackouts caused by guest   ${rack.blackouts()}\nblackouts caused by cat     0\n\nsigned, root`
        : 'prrrrp'));
      case 'dog': return print('U・ᴥ・U   you can spell it. i know what w-a-l-k means.');
      case 'pets': return print([
        petNames.cat.padEnd(8) + 'logged in as root',
        petNames.tabby.padEnd(8) + 'sleep mode',
        petNames.dog.padEnd(8) + 'dreaming in surround sound',
        petNames.pup.padEnd(8) + 'waiting for input (ball)',
        '\nTry cat or dog',
      ].join('\n'));
      case 'date': return print(document.getElementById('clock')!.textContent + ' in Kansas City');
      case 'rgb': return print('Gaming PC → ' + cycle());
      case 'rain': return rain();
      case 'clear': return log.replaceChildren();
      case 'exit': return panel.close();
      default: return print(/^sudo( |$)/.test(command) ? 'Only the cats have root.' : 'Unknown command. Try help.');
    }
  }
  panel.querySelector('form')!.onsubmit = event => {
    event.preventDefault();
    run(input.value);
  };
  panel.querySelectorAll<HTMLButtonElement>('[data-command]').forEach(b => b.onclick = () => run(b.dataset.command!));
  input.onkeydown = event => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    index = Math.max(0, Math.min(history.length,index + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[index] ?? '';
  };
  const room = () => office.dataset.room === 'homelab' ? 'homelab' : 'office';
  panel.addEventListener('toggle', () => {
    document.getElementById('terminal-name')!.textContent = 'guest@kyle · ~/' + room();
    if (panel.open && matchMedia('(pointer: fine)').matches) input.focus();
  });
}
