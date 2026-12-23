import type { rackControls } from './rack';

export function labExtras(office: HTMLElement, say: (message: string, x: number, y: number) => void,
  rack: ReturnType<typeof rackControls>) {
  const meter = document.getElementById('ups-meter')!;
  const toolbox = document.querySelector<HTMLButtonElement>('[data-object="tools"]')!;
  const lab = office.querySelector<HTMLElement>('.scene.lab-only')!;
  let meterTimer: number;
  let screwTimer: number;
  let packetTimer: number;
  let reply = 0;
  let socket: 'missing' | 'looking' | 'found' | 'returned' = 'missing';

  function label(button: HTMLButtonElement, text: string) {
    button.setAttribute('aria-label',text);
    button.querySelector('.tooltip')!.textContent = text;
  }
  function endPing() {
    clearTimeout(packetTimer);
    lab.classList.remove('pinging','dropped');
  }
  function straighten() {
    clearTimeout(screwTimer);
    lab.classList.remove('loose-screw');
  }
  return {
    leave() {
      clearTimeout(meterTimer);
      meter.hidden = true;
      endPing();
      straighten();
    },
    measure() {
      clearTimeout(meterTimer);
      meter.hidden = !meter.hidden;
      if (!meter.hidden) meterTimer = window.setTimeout(() => meter.hidden = true, 9000);
    },
    ping() {
      if (lab.classList.contains('pinging')) return;
      const online = rack.available();
      lab.classList.toggle('dropped',!online);
      lab.classList.add('pinging');
      packetTimer = window.setTimeout(() => {
        endPing();
        if (!online || !rack.available()) return say('No route to Ellie. Check the rack.', 35, 59);
        const answers = ['Ellie says pong.', '64 bytes of purr.', 'Request ignored on purpose.', 'Stop pinging me. I live in a box.'];
        say(answers[reply++ % answers.length], 42, 32);
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : online ? 950 : 480);
    },
    loosen() {
      if (lab.classList.contains('loose-screw')) return straighten();
      lab.classList.add('loose-screw');
      say('Oh. That was load-bearing.', 62, 55);
      screwTimer = window.setTimeout(straighten,3400);
    },
    toolbox() {
      if (socket === 'missing' || socket === 'looking') {
        socket = 'looking';
        lab.classList.add('socket-missing');
        say('Missing a 10 mm socket. Check behind the leaves?', 29, 32);
      } else if (socket === 'found') {
        socket = 'returned';
        lab.classList.remove('socket-found');
        label(toolbox,'Open the toolbox');
        say('All the sockets are back in the box.', 29, 32);
      } else say('Still got the 10 mm.', 29, 32);
    },
    search() {
      if (socket === 'looking' || socket === 'found') {
        socket = 'found';
        lab.classList.remove('socket-missing');
        lab.classList.add('socket-found');
        label(toolbox,'Return the socket');
        say('There it is! Back in the red box, please.', 28, 50);
      } else {
        say(socket === 'returned' ? 'Just leaves this time.' : 'Something rattles. Missing a tool?', 28, 50);
      }
    },
  };
}
