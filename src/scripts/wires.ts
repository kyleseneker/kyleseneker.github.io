export const size = 5;
export const total = size * size;
export const center = (total - 1) / 2;

const kcDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Chicago' });
export function puzzleWeek(now: Date) {
  // Work in calendar days after finding today's date in KC, including 23/25-hour days.
  const today = Date.parse(kcDay.format(now));
  return Array.from({length: 7}, (_,i) => new Date(today - (6-i)*86400000).toISOString().slice(0,10));
}

// Four bits, clockwise from north.
export function rotate(mask: number) {
  return ((mask << 1) & 15) | (mask >> 3);
}

function neighbor(index: number, direction: number) {
  if (direction === 0) return index - size;
  if (direction === 2) return index + size;
  if (direction === 1) return (index + 1) % size === 0 ? -1 : index + 1;
  return index % size === 0 ? -1 : index - 1;
}

export function powered(board: number[]) {
  const lit = new Set([center]);
  for (const index of lit) {
    for (let d = 0; d < 4; d++) {
      if (!(board[index] & (1 << d))) continue;
      const next = neighbor(index,d);
      if (board[next] & (1 << ((d + 2) % 4))) lit.add(next);
    }
  }
  return lit;
}

export function puzzle(seed: number) {
  function roll(limit: number) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return Math.floor(limit * seed / 4294967296);
  }
  // Grow one connected tree before turning the pieces. No tile is a decoy.
  const solution: number[] = Array(total).fill(0);
  const edges: [number,number][] = [];
  function extend(index: number) {
    for (let d = 0; d < 4; d++) {
      const next = neighbor(index,d);
      if (next >= 0 && next < total && !solution[next]) edges.push([index,d]);
    }
  }
  extend(center);
  while (edges.length) {
    const [[i,d]] = edges.splice(roll(edges.length),1);
    const next = neighbor(i,d);
    if (solution[next]) continue;
    solution[i] |= 1 << d;
    solution[next] |= 1 << ((d+2)%4);
    extend(next);
  }
  const start = solution.map(mask => {
    for (let n = roll(4); n; n--) mask = rotate(mask);
    return mask;
  });
  if (powered(start).size === total) start[0] = rotate(start[0]);
  return { start, solution };
}
