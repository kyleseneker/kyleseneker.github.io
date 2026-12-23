export interface Role {
  title: string;
  start: string;
  end: string;
  highlights: string[];
}

export interface Company {
  name: string;
  years: string;
  blurb: string;
  roles: Role[];
}

export const resume = {
  summary:
    'I lead Kubernetes runtime and release engineering for hundreds of GPU clusters at NVIDIA. I started my career automating server provisioning at Cerner, where I later founded the team behind the internal cloud. At HashiCorp, I built and led Infrastructure Services.',
  companies: [
    {
      name: 'NVIDIA',
      years: '2025 – now',
      blurb:
        'My team ships the Kubernetes runtime for hundreds of GPU clusters used in AI research.',
      roles: [
        {
          title: 'Software Engineering Manager, Production Engineering',
          start: 'Aug 2026',
          end: 'Present',
          highlights: [
            'Lead the team that builds and qualifies Kubernetes runtime releases for GPU clusters used in AI research',
            'Work with new NVIDIA Cloud Partners to integrate and test the runtime before they deploy it in production',
          ],
        },
        {
          title: 'Software Engineering Manager, DGX Cloud Compute',
          start: 'Oct 2025',
          end: 'Aug 2026',
          highlights: [
            'Led the DGX Cloud Compute team supporting tens of thousands of GPUs in NVIDIA and partner data centers',
            'Owned availability SLOs for the GPU fleet used to train models',
            'Replaced manual cluster provisioning with declarative configuration',
            'Automated repairs to return GPUs to service',
            'Started cross-team engineering guilds for observability, networking and security',
          ],
        },
      ],
    },
    {
      name: 'HashiCorp',
      years: '2021 – 2025',
      blurb:
        'I built the Infrastructure Services team. We cut failover time from eight hours to twenty minutes.',
      roles: [
        {
          title: 'Software Development Manager, Infrastructure Services (IBM)',
          start: 'Jun 2025',
          end: 'Oct 2025',
          highlights: [
            'Retained the entire Infrastructure Services team through the IBM integration',
          ],
        },
        {
          title: 'Senior Manager, Engineering, Infrastructure Services',
          start: 'May 2022',
          end: 'Jun 2025',
          highlights: [
            'Built the team running compute, networking, storage, routing and secrets for HashiCorp’s SaaS platforms',
            'Launched HCP Terraform in the EU for enterprise customers with data residency requirements',
            'Cut disaster recovery failover time from 8 hours to 20 minutes using a process that other teams adopted',
            'Resolved recurring failures in traffic routing and service discovery',
            'Helped an engineer grow into a Staff SRE role',
          ],
        },
        {
          title: 'Manager, Engineering, Terraform Cloud Infrastructure',
          start: 'Jul 2021',
          end: 'May 2022',
          highlights: [
            'Managed the team running compute and core services for Terraform Cloud',
            'Redesigned the SRE interview process',
            'Promoted two engineers to Senior SRE II',
            'Standardized incident response across teams with runbooks, defined on-call roles and blameless reviews',
          ],
        },
      ],
    },
    {
      name: 'Cerner',
      years: '2013 – 2021',
      blurb:
        'I started out writing Ruby and went on to build the team behind Cerner’s internal cloud. We cut the wait for a server from days to minutes.',
      roles: [
        {
          title: 'Lead Engineering Manager, Infrastructure Automation Platforms',
          start: 'Jun 2017',
          end: 'Jun 2021',
          highlights: [
            'Founded the team that built Cerner’s internal cloud and automated provisioning for physical servers, VMs, storage and networks',
            'Added WAN circuit tracking to the platform',
            'Cut provisioning time from days to minutes by replacing tickets with self-service APIs',
            'Scaled the platform to handle thousands of infrastructure requests a month worldwide',
          ],
        },
        {
          title: 'Senior Software Engineer, Infrastructure Automation',
          start: 'Jun 2013',
          end: 'Jun 2017',
          highlights: ['Built Ruby on Rails services to provision bare metal servers, configure VLANs and allocate SAN storage'],
        },
      ],
    },
  ] satisfies Company[],
  skills: [
    ['Leadership', 'Managing distributed teams, organizational design, hiring, coaching and promotions'],
    ['Infrastructure', 'GPU fleets, Kubernetes, release qualification, bare metal and VM provisioning, infrastructure as code'],
    ['Reliability', 'Availability SLOs, incident command, on-call rotations, blameless reviews, disaster recovery, observability'],
    ['Programming', 'Go, Ruby, Python, Linux internals, eBPF'],
  ],
  education: [{ school: 'University of Kansas', degree: 'BS, Computer Science', year: '2013' }],
};
