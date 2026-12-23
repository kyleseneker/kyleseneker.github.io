// Orthographic blockout in mm, viewed at 45° from the two open sides.
export const slope = .28;
export const horizontal = .22;
export const rise = horizontal * slope;
export const vertical = horizontal * Math.sqrt(2 * (1 - slope ** 2));

export function project(left: number, right: number, height: number) {
  return [
    768 + horizontal * (right - left),
    574 + rise * (left + right) - vertical * height,
  ] as const;
}

// Top of the rack face and the front left corner of the printer cart.
export const rackTop = project(1360, 430, 1010);
export const cartTop = project(2720, 550, 660);

// Top-left corner and dimensions on each wall, before the slope is applied.
export const officeWindow = { x: 945, y: 94, width: 478, height: 304 };
export const monitor = { x: 278, y: 393, width: 130, height: 99 };

export const petNames = { cat: 'Ellie', tabby: 'Laney', dog: 'Clover', pup: 'Molly' } as const;

const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Chicago' });
export function roomCalendar(now: Date) {
  const date = calendar.format(now);
  const month = Number(date.slice(5, 7));
  return {
    day: Date.parse(date) / 86400000,
    season: ['winter','spring','summer','fall'][Math.floor(month % 12 / 3)],
    lights: month === 12 || (month === 1 && Number(date.slice(8)) <= 6),
  };
}
