import assert from 'node:assert/strict';
import test from 'node:test';
import { models, pitch, thickness } from '../src/data/prints.ts';
import { stl } from '../src/lib/print-stl.ts';

for (const model of models) {
  test(model.title + ' prints as a single closed solid with its back on the plate', () => {
    const bytes = new DataView(stl(model));
    const count = bytes.getUint32(80, true);
    assert.equal(bytes.byteLength, 84 + 50 * count);
    const edges = new Map();
    const neighbors = Array.from({ length: count }, () => []);
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    let volume = 0;
    for (let i = 0; i < count; i++) {
      const read = offset => [0, 4, 8].map(j => bytes.getFloat32(84 + 50*i + offset + j, true));
      const normal = read(0);
      const a = read(12), b = read(24), c = read(36);
      const [ux, uy, uz] = b.map((x, j) => x - a[j]);
      const [vx, vy, vz] = c.map((x, j) => x - a[j]);
      const cross = [uy*vz - uz*vy, uz*vx - ux*vz, ux*vy - uy*vx];
      const area = Math.hypot(...cross);
      assert.ok(area > 0);
      assert.ok(cross.every((n,j) => n === area * normal[j]));
      volume += cross[2] * a[2] / 2;
      for (const [from, to] of [[a,b], [b,c], [c,a]]) {
        from.forEach((n,j) => {
          min[j] = Math.min(min[j], n);
          max[j] = Math.max(max[j], n);
        });
        const key = from + '>' + to;
        assert.ok(!edges.has(key), 'repeated directed edge ' + key);
        edges.set(key, i);
        const other = edges.get(to + '>' + from);
        if (other !== undefined) {
          neighbors[i].push(other);
          neighbors[other].push(i);
        }
      }
    }
    assert.ok(neighbors.every(adjacent => adjacent.length === 3), 'open seam');
    const seen = new Set([0]);
    for (const face of seen) neighbors[face].forEach(n => seen.add(n));
    assert.equal(seen.size, count);
    assert.deepEqual(min, [0,0,0]);
    assert.deepEqual(max, [model.rows[0].length * pitch, model.rows.length * pitch, thickness]);
    assert.ok(max.every(value => value <= 256));
    const filled = model.rows.join('').match(/#/g).length;
    assert.equal(volume, filled * pitch * pitch * thickness);
  });
}
