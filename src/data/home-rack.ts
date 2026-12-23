// Physical layout from the homelab hardware inventory. Unit ranges run bottom to top.
export const rackUnit = 44.45; // mm
export const rackHeight = 15;
export const mounts = {
  patch: [15, 15],
  switch: [14, 14],
  shelf: [8, 9],
  nas: [6, 7],
  brush: [5, 5],
  pdu: [3, 4],
  ups: [1, 2],
} as const;

// Front-panel coordinates in mm from the top left of each 442 mm chassis.
export const bays = Array.from({ length: 7 }, (_, i) => ({
  x: i < 3 ? 36 + i * 108 : 5 + (i - 3) * 108,
  y: i < 3 ? 11 : 47,
}));
export const ports = Array.from({ length: 16 }, (_, i) => ({
  port: i + 1,
  x: 259 + Math.floor(i / 2) * 16,
  y: i % 2 ? 24 : 10,
}));
export const sockets = Array.from({ length: 16 }, (_, i) => ({
  x: i < 12 ? 52 + i * 27.5 : 67 + (i - 12) * 90,
  y: i < 12 ? 7 : 49,
  horizontal: i < 12,
}));
