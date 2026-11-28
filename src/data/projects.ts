export interface Project {
  name: string;
  url: string;
  description: string;
  onResume?: boolean;
}

export const projects: Project[] = [
  {
    name: 'Arrchitect',
    url: 'https://github.com/kyleseneker/arrchitect',
    description:
      'Configure and wire Sonarr, Radarr, Prowlarr, Jellyfin, Plex and other self-hosted media apps as Kubernetes resources',
    onResume: true,
  },
  {
    name: 'Homelab',
    url: '/homelab/',
    description: 'Infrastructure-as-code for my homelab',
  },
  {
    name: 'Sunroof',
    url: 'https://getsunroof.com',
    description: 'A delayed camera time capsule app for iOS',
  },
  {
    name: 'tinybpf',
    url: 'https://github.com/kyleseneker/tinybpf',
    description: 'Build eBPF programs in Go via TinyGo',
    onResume: true,
  },
  {
    name: 'goedit',
    url: 'https://github.com/kyleseneker/goedit',
    description: 'Vim-inspired terminal text editor written in Go',
  },
];
