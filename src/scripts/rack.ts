export type Circuit = 'mains' | 'uplink' | 'host' | 'storage';
export type RackState = Record<Circuit, boolean> & { battery: number };

const drainPerSecond = 20;

export function rackStatus(state: RackState) {
  const powered = state.mains || state.battery > 0;
  const power = state.mains ? 'online' : powered ? 'battery' : 'off';
  // Leave the switch on while the host and storage shut down on the last bit of battery.
  const standby = !state.mains && state.battery <= drainPerSecond;
  const host = !standby && state.host;
  const storage = !standby && state.storage;
  const [failure, note] = !powered ? ['Restore rack power', 'The battery ran out. The whole rack is down.'] :
    standby ? ['Restore rack power', 'Only the switch is still up.'] :
    !state.uplink ? ['Reconnect the uplink', 'The rack’s cut off from the house.'] :
    !host ? ['Start the MS-01', 'All three nodes went down with the host.'] :
    !storage ? ['Start the NAS', 'The cluster is up, but it can’t reach the media files.'] :
    !state.mains ? ['', 'The UPS buys you five seconds here.'] : ['', ''];
  const report = {
    mains: state.mains ? 'On mains' : `UPS ${state.battery}%`,
    uplink: !state.uplink ? 'Unplugged' : powered ? 'Connected' : 'No power',
    host: host ? '3 nodes up' : powered ? '0 nodes up' : 'No power',
    storage: !storage ? powered ? 'Offline' : 'No power' : host ? 'Mounted' : 'Online',
  };
  return { power, standby, host, storage, failure, note, report };
}

export function rackControls(
  office: HTMLElement,
  say: (message: string, x: number, y: number) => void,
  blackout: () => void,
  setFailure: (reason: string) => void,
) {
  const panel = document.getElementById('lab')!;
  const invitation = document.querySelector<HTMLElement>('#invitation span')!;
  const rule = invitation.textContent;
  const labIntro = document.getElementById('lab-intro')!;
  const outage = document.getElementById('outage')!;
  const message = document.getElementById('rack-note')!;
  const normal = message.textContent;
  const status = document.getElementById('lab-status')!;
  const controls = panel.querySelectorAll<HTMLButtonElement>('[data-circuit]');
  const state: RackState = { mains: true, uplink: true, host: true, storage: true, battery: 100 };
  let blackouts = 0;
  let draining: number;

  function labelSpot(id: string, label: string) {
    const spot = document.querySelector<HTMLButtonElement>(`[data-object="${id}"]`)!;
    spot.setAttribute('aria-label', label);
    spot.querySelector('.tooltip')!.textContent = label;
  }

  function render() {
    const { power, standby, host, storage, failure, note, report } = rackStatus(state);
    office.dataset.power = power;
    office.classList.toggle('unplugged', !state.mains);
    office.classList.toggle('no-network', !state.uplink);
    office.classList.toggle('host-down', !host);
    office.classList.toggle('nas-down', !storage);
    office.style.setProperty('--charge', String(state.battery / 100));
    const meter = document.getElementById('ups-meter')!;
    meter.textContent = `IN ${state.mains ? 121 : 0}V · OUT ${power === 'off' ? 0 : 121}V · BAT ${state.battery}%`;
    setFailure(failure);
    controls.forEach(button => {
      const key = button.dataset.circuit as Circuit;
      button.disabled = standby && (key === 'host' || key === 'storage');
      button.setAttribute('aria-checked', String(!button.disabled && state[key]));
      button.querySelector('small')!.textContent = report[key];
    });
    labelSpot('plug', state.mains ? 'Pull the plug' : 'Restore power');
    labelSpot('patch', state.uplink ? 'Unplug network' : 'Reconnect network');
    labIntro.hidden = !state.mains;
    outage.hidden = state.mains;
    if (!state.mains) outage.querySelector('span')!.textContent = power === 'off' ? 'We’ll blame the cat.' : `Battery left · ${state.battery / drainPerSecond}s`;
    invitation.textContent = state.mains ? rule : 'Plug it back in';
    message.textContent = note || normal;
    status.textContent = failure || (power === 'battery' ? `On battery · ${state.battery}%` : 'Media online');
  }

  function toggle(key: Circuit) {
    if (key === 'mains') {
      window.clearInterval(draining);
      const wasOff = !state.battery;
      state.mains = !state.mains;
      state.battery = 100;
      if (state.mains) {
        say(wasOff ? 'There’s that hum again.' : 'Nobody saw a thing.', 32, 55);
      } else {
        say(blackouts ? 'Oh, we’re doing this again.' : 'I knew you’d do that.', 32, 55);
        draining = window.setInterval(() => {
          state.battery = Math.max(0, state.battery - drainPerSecond);
          render();
          if (!state.battery) {
            window.clearInterval(draining);
            blackouts++;
            blackout();
            if (office.dataset.room === 'homelab') say('There went the fans.', 43, 32);
            else say('The closet just went quiet.', 31, 62);
          }
        }, 1000);
      }
    } else {
      state[key] = !state[key];
      if (key === 'uplink') say(state.uplink ? 'Cable’s back in.' : 'Buffering. Still buffering.', 30, 69);
    }
    render();
  }

  controls.forEach(button => {
    button.onclick = () => toggle(button.dataset.circuit as Circuit);
  });
  for (const zone of panel.querySelectorAll<HTMLElement>('[data-mirror]')) {
    zone.onclick = () => document.getElementById(zone.dataset.mirror!)!.click();
  }
  document.getElementById('invitation')!.onclick = () => toggle('mains');
  render();
  return {
    toggle,
    blackouts: () => blackouts,
    available: () => !rackStatus(state).failure,
    diagnostics: () => {
      const { report, failure } = rackStatus(state);
      return [
        'Server closet · simulation',
        'UPS       ' + report.mains,
        'Uplink    ' + report.uplink,
        'MS-01     ' + report.host,
        'UNAS Pro  ' + report.storage,
        failure ? 'Media     Offline · ' + failure + '\nType rack to fix it.' : 'Media     Online',
      ].join('\n');
    },
  };
}
