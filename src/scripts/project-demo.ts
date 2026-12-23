const stages = [
  ['probe.go', 'A Go probe for the execve syscall.', 'Compile with TinyGo'],
  ['LLVM IR', 'TinyGo compiles the probe to LLVM IR.', 'Build with tinybpf'],
  ['probe.bpf.o', 'The ELF file contains the BPF bytecode.', 'Generate the loader'],
  ['Go loader', 'The Go program attaches the probe to sys_enter_execve.', 'Simulate an exec'],
  ['exec by pid 48213', 'The probe wrote PID 48213 to the ring buffer.', 'Start over'],
];

// Move the live controls between the laptop and the page, including any unfinished edits.
const previews = new Map<string, HTMLDetailsElement>();
export function attachDemos() {
  for (const sheet of document.querySelectorAll<HTMLElement>('main .project-sheet[data-project]')) {
    const repo = sheet.dataset.project!;
    const preview = previews.get(repo);
    const initial = sheet.querySelector('details');
    if (!preview) {
      wireDemo(initial!.querySelector<HTMLElement>('[data-demo]')!);
      previews.set(repo, initial!);
    } else if (preview !== initial) {
      initial?.remove();
      sheet.append(preview);
    }
  }
}

function wireDemo(demo: HTMLElement) {
  const button = demo.querySelector('button')!;
  const report = demo.querySelector('output')!;
  switch (demo.dataset.demo) {
    case 'arrchitect': {
      const wires = demo.querySelector<HTMLElement>('.wiring')!;
      button.onclick = async () => {
        button.disabled = true;
        for (const [count, text] of ['Waiting for Prowlarr to reconnect.', 'Sonarr connected.', 'Both links restored.'].entries()) {
          wires.dataset.links = String(count);
          report.textContent = text;
          if (count < 2) await new Promise(resolve => setTimeout(resolve, 750));
        }
        button.disabled = false;
      };
      break;
    }
    case 'tinybpf': {
      let step = 0;
      button.onclick = () => {
        step = (step + 1) % stages.length;
        const [title, description, action] = stages[step];
        demo.querySelector('strong')!.textContent = title;
        demo.querySelector('span')!.textContent = description;
        button.textContent = action + (step === stages.length - 1 ? ' ↻' : ' →');
        demo.querySelectorAll('i').forEach((dot,i) => dot.classList.toggle('done', i <= step));
      };
      break;
    }
    case 'homelab':
      button.onclick = () => {
        const on = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', String(on));
        button.textContent = on ? 'MS-01 · Power off' : 'MS-01 · Power on';
        report.textContent = on ? '3 nodes on one PC.' : 'There went all three.';
      };
      break;
    case 'goedit': editor(demo, report);
  }
}

function editor(demo: HTMLElement, status: HTMLOutputElement) {
  const text = demo.querySelector('textarea')!;
  const keys = demo.querySelector<HTMLElement>('.editor-keys')!;
  const mode = demo.querySelector<HTMLButtonElement>('[data-mode]')!;
  const reopen = demo.querySelector<HTMLButtonElement>('[data-reopen]')!;
  let command = '';
  let saved = text.value;
  function editing(insert: boolean) {
    command = '';
    status.textContent = insert ? 'INSERT' : 'NORMAL';
    mode.textContent = insert ? 'Esc' : 'i';
    text.readOnly = !insert;
    text.focus();
  }
  function quit(save: boolean) {
    if (save) saved = text.value;
    status.textContent = save ? 'SAVED' : 'QUIT';
    text.hidden = keys.hidden = true;
    reopen.hidden = false;
    reopen.focus();
  }
  mode.onclick = () => editing(text.readOnly);
  demo.querySelector<HTMLButtonElement>('[data-save]')!.onclick = () => quit(true);
  demo.querySelector<HTMLButtonElement>('[data-quit]')!.onclick = () => quit(false);
  reopen.onclick = () => {
    text.value = saved;
    text.hidden = keys.hidden = false;
    reopen.hidden = true;
    editing(true);
  };
  text.onkeydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    const key = event.key;
    if (key === 'Escape' && (!text.readOnly || command)) {
      event.preventDefault();
      editing(false);
      return;
    }
    if (!text.readOnly || key === 'Tab') return;
    if (key === 'i' && !command) {
      event.preventDefault();
      editing(true);
    } else if (key === 'Enter' && command) {
      event.preventDefault();
      if (command === ':wq' || command === ':q!') quit(command === ':wq');
      else if (command === ':q' && saved === text.value) quit(false);
      else {
        status.textContent = ':wq / :q!';
        command = '';
      }
    } else if (key === ':' || (command && (key === 'Backspace' || key.length === 1))) {
      event.preventDefault();
      command = key === 'Backspace' ? command.slice(0, -1) : (command + key).slice(0, 8);
      status.textContent = command || 'NORMAL';
    }
  };
}
