export interface Job {
  company: string;
  role: string;
  start: string;
  end: string;
  highlights: string[];
}

export const resume = {
  summary:
    'Engineering manager leading the team that builds bare metal and VM automation for NVIDIA DGX Cloud. Focused on how the smallest details in a provisioning layer shape the reliability of the whole stack.',
  experience: [
    {
      company: 'NVIDIA',
      role: 'Engineering Manager, DGX Cloud Compute',
      start: 'TODO',
      end: 'Present',
      highlights: [
        'Lead the Compute team, which builds the BMaaS/VMaaS automation that turns racks of bare metal into composable AI infrastructure',
        'TODO',
      ],
    },
    {
      company: 'TODO',
      role: 'TODO',
      start: 'TODO',
      end: 'TODO',
      highlights: ['TODO'],
    },
  ] satisfies Job[],
  skills: ['Go', 'Ruby', 'Python', 'TODO'],
  education: [{ school: 'TODO', degree: 'TODO', year: 'TODO' }],
};
