import { pitch, thickness, type PrintModel } from '../data/prints.ts';

type Point = [number, number, number];

// Emit only exposed faces, with the same cell boundaries on adjoining triangles.
export function stl(model: PrintModel) {
  const triangles: number[][] = [];
  function quad(normal: Point, a: Point, b: Point, c: Point, d: Point) {
    triangles.push([...normal, ...a, ...b, ...c], [...normal, ...a, ...c, ...d]);
  }
  model.rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '#') continue;
      const x = i * pitch;
      const y = (model.rows.length - 1 - j) * pitch;
      const layer = (z: number): Point[] => [
        [x, y, z], [x + pitch, y, z], [x + pitch, y + pitch, z], [x, y + pitch, z],
      ];
      const [a, b, c, d] = layer(0);
      const [e, f, g, h] = layer(thickness);
      quad([0, 0, -1], d, c, b, a);
      quad([0, 0, 1], e, f, g, h);
      if (row[i-1] !== '#') quad([-1, 0, 0], d, a, e, h);
      if (row[i+1] !== '#') quad([1, 0, 0], b, c, g, f);
      if (model.rows[j-1]?.[i] !== '#') quad([0, 1, 0], c, d, h, g);
      if (model.rows[j+1]?.[i] !== '#') quad([0, -1, 0], a, b, f, e);
    }
  });
  const buffer = new ArrayBuffer(84 + triangles.length * 50);
  const data = new DataView(buffer);
  new TextEncoder().encodeInto('Kyle Seneker / ' + model.title + ' / mm', new Uint8Array(buffer, 0, 80));
  data.setUint32(80, triangles.length, true);
  triangles.forEach((triangle, i) => {
    triangle.forEach((value, j) => data.setFloat32(84 + i * 50 + j * 4, value, true));
  });
  return buffer;
}
