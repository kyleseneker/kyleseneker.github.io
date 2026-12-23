export const p1s = { width: 389, depth: 389, height: 458 };
export const spools = [
  { name: 'Marigold', color: '#ffb12e' },
  { name: 'Chili', color: '#ff543d' },
  { name: 'Sky', color: '#6fb3ff' },
  { name: 'Ivory', color: '#ffecc8' },
];

// The silhouette stands on the shelf. For slicing, its flat back goes on the plate.
export const pitch = 6;
export const thickness = 24;
export const models = [
  {
    id: 'cat', title: 'Stowaway',
    note: 'The cat gets the box the printer came in. You get the cat.',
    rows: [
      '###.............###',
      '####...........####',
      '#####.........#####',
      '######.......######',
      '###################',
      '###################',
      '###################',
      '####...#####...####',
      '####...#####...####',
      '###################',
      '########...########',
      '.########.########.',
      '..###############..',
      '....###########....',
    ],
  },
  {
    id: 'rocket', title: 'Liftoff',
    note: 'Based on the rocket sketch above my desk.',
    rows: [
      '.......#.......',
      '......###......',
      '.....#####.....',
      '....#######....',
      '...#########...',
      '...###...###...',
      '...##.....##...',
      '...##.....##...',
      '...###...###...',
      '...#########...',
      '..###########..',
      '.#############.',
      '###############',
      '###.#######.###',
      '##...#####...##',
      '##....###....##',
      '##.....#.....##',
    ],
  },
  {
    id: 'heart', title: 'Extra life',
    note: 'Remember passing the controller when you died? This buys you another turn.',
    rows: [
      '..#####.....#####..',
      '.#######...#######.',
      '#########.#########',
      '###...#############',
      '##..###############',
      '##..###############',
      '###################',
      '.#################.',
      '..###############..',
      '...#############...',
      '....###########....',
      '.....#########.....',
      '......#######......',
      '.......#####.......',
    ],
  },
];

export type PrintModel = typeof models[number];

export function outline(rows: string[]) {
  return rows.flatMap((row, y) => [...row.matchAll(/#+/g)].map(run => {
    const width = run[0].length;
    return `M${run.index} ${y}h${width}v1h-${width}Z`;
  })).join('');
}
