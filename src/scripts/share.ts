import { loopStation, stations } from '../data/stations.ts';

export interface Pattern {
  bpm: number;
  tone: number;
  rows: number[];
}

export function encode({ bpm,tone,rows }: Pattern) {
  return [bpm,tone,...rows].map(x => x.toString(16).padStart(2,'0')).join('');
}

export const familyLoop = encode({ bpm: 72, tone: 1, rows: [64,16,8,4,0,1,0,0] });

export function decode(value?: string | null): Pattern | undefined {
  if (!value || !/^[0-9a-f]{20}$/.test(value)) return;
  const [bpm,tone,...rows] = value.match(/../g)!.map(h => parseInt(h,16));
  if (bpm >= 52 && bpm <= 144 && tone <= 2) return { bpm,tone,rows };
}

export type Effect = 'rain' | 'snow' | 'cloud' | 'clear' | 'fireworks';

export function parseSeat(value: string) {
  const match = /^(day|dusk|night)-(rain|snow|cloud|clear|fireworks)-([a-z0-9-]+)$/.exec(value);
  if (!match) return;
  const [, light, sky, track] = match;
  if (sky === 'fireworks' && light !== 'night') return;
  const loop = decode(track);
  const station = loop ? loopStation : stations.findIndex(s => s.key === track && s.key !== 'loop');
  if (station === -1) return;
  return { light, sky: sky as Effect, loop, station };
}
