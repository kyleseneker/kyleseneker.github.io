export interface Project {
  name: string;
  repo: string;
  url: string;
  description: string;
  folderNote: string;
  stack: string;
  preview: string;
  story: string;
  reveal: string;
  docs?: string;
  related?: { href: string; label: string };
  onResume?: boolean;
}

export const projects: Project[] = [
  {
    name: 'Arrchitect',
    repo: 'arrchitect',
    stack: 'Kubernetes · GitOps',
    preview: 'Rebuild the stack and watch Prowlarr reconnect to Sonarr and Radarr. I used to do this part by hand.',
    story: 'After a rebuild, every pod in my media stack could be healthy and I’d still have to log in to Prowlarr to tell it where to find Sonarr. The part of Arrchitect I like best is a field called appRef. It lets me refer to Sonarr by name wherever I need it. If its address changes, I have one place to fix it.',
    reveal: 'Rebuild the stack',
    related: { href: '/#lab', label: 'Visit the rack' },
    folderNote: 'The last five minutes of rebuilding my media stack.',
    docs: '/arrchitect/',
    url: 'https://github.com/kyleseneker/arrchitect',
    description: 'Kubernetes resources for configuring and connecting self-hosted media apps',
    onResume: true,
  },
  {
    name: 'tinybpf',
    repo: 'tinybpf',
    stack: 'Go · TinyGo · eBPF',
    preview: 'This probe reports which process called execve. Here’s how it gets from a Go source file into the kernel.',
    story: 'I wanted to write an eBPF probe and its userspace loader in Go. TinyGo gets the probe as far as LLVM IR. From there, tinybpf builds a BPF ELF object and reads it back to generate the loader. Each map gets its own field, which means the Go compiler can tell me when I’ve misspelled one.',
    reveal: 'Follow the build',
    folderNote: 'An eBPF probe and loader, both written in Go.',
    docs: '/tinybpf/',
    url: 'https://github.com/kyleseneker/tinybpf',
    description: 'A toolchain for compiling eBPF with TinyGo and generating typed Go loaders',
    onResume: true,
  },
  {
    name: 'Homelab',
    repo: 'homelab',
    stack: 'Proxmox · Terraform · Argo CD',
    preview: 'The control plane and both workers are VMs on the same MS-01. Go ahead and turn it off.',
    story: 'I can drain either worker in my Kubernetes cluster and the other has room to take over. That’s handy for practicing upgrades. All three nodes are VMs on one MS-01, though, so rebooting Proxmox takes the entire cluster down.',
    reveal: 'Restart the host',
    related: { href: '/#log', label: 'A letter to core 12' },
    folderNote: 'Three nodes share one power button.',
    docs: '/homelab/',
    url: 'https://github.com/kyleseneker/homelab',
    description: 'Terraform and Argo CD configuration for my home Kubernetes cluster',
  },
  {
    name: 'Sunroof',
    repo: 'sunroof',
    stack: 'React Native · TypeScript · iOS',
    preview: 'In Sunroof you pick the date you can see your photos again. I’ve shortened the wait here to about a second.',
    story: 'I like the idea of coming home from a trip with a roll of film someone else helped shoot. In Sunroof we can put our pictures in the same time capsule and pick the date it opens. There might be a voice memo in there, too.',
    reveal: 'Develop the picture',
    related: { href: '/#camera', label: 'Send yourself a postcard' },
    folderNote: 'An iPhone camera that makes you wait for the pictures.',
    url: 'https://github.com/kyleseneker/sunroof',
    description: 'An iPhone app that saves photos, recordings and notes for a date you choose',
  },
  {
    name: 'goedit',
    repo: 'goedit',
    stack: 'Go · Terminal',
    preview: 'Edit my weekend plans. Press Esc, then type :wq to save or :q! to leave them alone.',
    story: 'Type a line, backspace over the whole thing and type it again. In canonical mode the terminal driver keeps all that indecision to itself. An editor needs to see every keystroke, so goedit, my take on Vim, started with getting the terminal into raw mode. It has split windows and project search now, but it still thinks in keystrokes. When I repeat a change with the period key, it just types the whole thing again.',
    reveal: 'Try the editor',
    related: { href: '/#keys', label: 'Race the cat' },
    folderNote: 'A terminal editor you can quit with :wq.',
    docs: '/goedit/',
    url: 'https://github.com/kyleseneker/goedit',
    description: 'A Vim-inspired terminal editor written in Go',
  },
];
