// Label scale for a drawing shown at `px` screen pixels per drawing unit.
// Drawings are authored for roughly 0.85 px per unit; below that, labels grow so they stay readable,
// and below `COMPACT` the optional `.fine` labels are hidden.
export const COMPACT = 0.6;

export function labelScale(px: number) {
  return Math.min(1.7, Math.max(1, 1.05 / px));
}

export function applyFit(svg: SVGSVGElement, px: number) {
  svg.style.setProperty('--ls', labelScale(px).toFixed(3));
  svg.classList.toggle('compact', px < COMPACT);
}
