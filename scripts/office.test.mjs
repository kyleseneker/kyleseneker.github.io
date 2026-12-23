import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { stations, songs, loopStation, rainStation, dialNumber } from '../src/data/stations.ts';
import { decode, encode, familyLoop, parseSeat } from '../src/scripts/share.ts';
import { center, powered, puzzle, puzzleWeek, rotate, size, total } from '../src/scripts/wires.ts';
import { visit } from '../src/scripts/goodbye.ts';
import { trace } from '../src/scripts/scope.ts';
import { flight } from '../src/scripts/film.ts';
import { rackStatus } from '../src/scripts/rack.ts';
import { bays, mounts, ports, rackHeight, rackUnit, sockets } from '../src/data/home-rack.ts';
import { project, roomCalendar, slope } from '../src/data/room.ts';
import { lightsAfter, ironTarget } from '../src/scripts/toys.ts';
import { effects, patch, readWiring, triggers } from '../src/scripts/house-rules.ts';
import { teamFor, teams } from '../src/data/pennants.ts';
import { shelf, paintBookmark } from '../src/data/shelf.ts';

test('the puzzle week rolls forward at KC midnight through DST and New Year', () => {
  for (const [midnight, first] of [
    ['2026-03-09T05:00:00Z', '2026-03-03'],
    ['2026-11-02T06:00:00Z', '2026-10-27'],
    ['2027-01-01T06:00:00Z', '2026-12-26'],
  ]) {
    const before = puzzleWeek(new Date(Date.parse(midnight) - 1));
    const week = puzzleWeek(new Date(midnight));
    assert.equal(week[0], first);
    assert.equal(week.at(-1), midnight.slice(0,10));
    assert.deepEqual(week.slice(0,6), before.slice(1));
  }
});

test('the seasons and the window lights follow the Kansas City calendar', () => {
  for (const [date, season, lights] of [
    ['2026-03-01T06:00:00Z', 'spring', false],
    ['2026-06-01T05:00:00Z', 'summer', false],
    ['2026-09-01T05:00:00Z', 'fall', false],
    ['2026-12-01T06:00:00Z', 'winter', true],
    ['2027-01-07T06:00:00Z', 'winter', false],
  ]) {
    const now = roomCalendar(new Date(date));
    const before = roomCalendar(new Date(Date.parse(date) - 1));
    assert.equal(now.day, before.day + 1);
    assert.equal(now.season, season);
    assert.equal(now.lights, lights);
    assert.ok(before.lights !== now.lights || before.season !== now.season);
  }
});

test('the KC pennant turns over at local midnight in winter and summer', () => {
  for (const midnight of ['2026-12-21T06:00:00Z', '2026-06-22T05:00:00Z']) {
    const sunday = new Date(Date.parse(midnight) - 1);
    const monday = new Date(midnight);
    assert.equal(teamFor('daily', sunday).id, 'chiefs');
    assert.equal(teamFor('daily', monday).id, 'monarchs');
    assert.equal(teamFor('royals', sunday), teamFor('royals', monday));
    assert.equal(teamFor('royals', monday).id, 'royals');
    for (const fallback of [null, 'unknown']) assert.equal(teamFor(fallback, monday), teamFor('daily', monday));
  }
});

test('all seven KC teams get a day on the wall', () => {
  const week = Array.from({ length: 7 }, (_, i) => teamFor('daily', new Date(Date.UTC(2026, 11, 20 + i, 12))));
  assert.equal(new Set(week).size, 7);
  assert.deepEqual(new Set(week), new Set(teams));
});

test('each book paints a distinct full-size wallpaper on the Pixel pad', () => {
  const artwork = new Set();
  assert.equal(new Set(shelf.map(book => book.id)).size, shelf.length);
  for (const book of shelf) {
    const pixels = [];
    paintBookmark({
      fillRect(x, y, w, h) {
        assert.deepEqual([x, y, w, h], [pixels.length % 32, Math.floor(pixels.length / 32), 1, 1]);
        assert.match(this.fillStyle, /^#[0-9a-f]{6}$/i);
        pixels.push(this.fillStyle);
      },
    }, book);
    assert.equal(pixels.length, 32 * 18, book.id);
    artwork.add(pixels.join(''));
  }
  assert.equal(artwork.size, shelf.length);
});

test('house rules move occupied cables, unplug on repeat and keep the original draft', () => {
  const original = readWiring('32500');
  const moved = patch(original, 0, 2);
  assert.deepEqual(moved, [2,0,5,0,0]);
  assert.deepEqual(patch(moved, 0, 2), [0,0,5,0,0]);
  assert.deepEqual(original, [3,2,5,0,0]);
  assert.equal(effects[original[0] - 1].key, 'light');
  assert.deepEqual(triggers[0].objects, ['cat', 'tabby']);
});

test('room links allow only a single cable per jack and can represent an empty board', () => {
  assert.deepEqual(readWiring('00000'), [0,0,0,0,0]);
  for (const code of [undefined, null, '', '1234', '123456', '10001', '00006', '0 123', '1234a']) {
    assert.equal(readWiring(code), undefined);
  }
  for (let i = 0; i < triggers.length; i++) {
    for (let j = 1; j <= effects.length; j++) {
      const next = patch(readWiring('12345'), i, j);
      assert.deepEqual(readWiring(next.join('')), next);
    }
  }
});

test('light switches flip orthogonal neighbors without wrapping rows', () => {
  const lit = (...keys) => lightsAfter(new Set(keys)).flatMap((on,i) => on ? [i] : []);
  assert.deepEqual(lit(), []);
  assert.deepEqual(lit(3), [2,3,7]);
  assert.deepEqual(lit(9), [5,8,9,10,13]);
  assert.deepEqual(lit(0,1), [2,4,5]);
  assert.deepEqual(lit(15), [11,14,15]);
});

test('each solder joint has a reachable target in manual heat mode', () => {
  for (let i = 0; i < 5; i++) {
    const { left, right } = ironTarget(i);
    assert.ok(0 < left && right < 100);
    assert.ok(Math.ceil(left / 10) * 10 <= right);
  }
});

test('the floor and wall tops follow the same diagonals in both room guides', () => {
  const edge = ([x, y], [u, v]) => [u - x, v - y].map(n => +n.toFixed(2));
  const left = project(3400, 0, 0);
  const right = project(0, 3400, 0);
  const front = project(3400, 3400, 0);
  const backTop = project(0, 0, 1850);
  assert.deepEqual(edge(right, front), edge(backTop, project(3400, 0, 1850)));
  assert.deepEqual(edge(left, front), edge(backTop, project(0, 3400, 1850)));
  assert.deepEqual(edge(backTop, project(0, 0, 0)), [0, 552.56]);
  assert.deepEqual(edge(left, front), [748, 209.44]);
  assert.equal(slope, 0.28);
});

test('the server closet fits the hardware in a 15U wall rack', () => {
  const slots = Array(rackHeight).fill(null);
  for (const [name, [bottom, top]] of Object.entries(mounts)) {
    for (let u = bottom; u <= top; u++) {
      assert.equal(slots[u - 1], null, 'overlapping equipment at U' + u);
      slots[u - 1] = name;
    }
  }
  assert.equal(rackUnit * rackHeight, 666.75);
  assert.deepEqual(slots.reverse(), [
    'patch', 'switch', null, null, null, null, 'shelf', 'shelf',
    'nas', 'nas', 'brush', 'pdu', 'pdu', 'ups', 'ups',
  ]);
  assert.equal(bays.length, 7);
  assert.equal(ports.length, 16);
  assert.equal(sockets.length, 16);
});

const online = { mains: true, battery: 100, uplink: true, host: true, storage: true };

test('unplugging the uplink isolates the rack without breaking the storage mount', () => {
  const rack = rackStatus({ ...online, uplink: false });
  assert.equal(rack.power, 'online');
  assert.equal(rack.report.uplink, 'Unplugged');
  assert.equal(rack.report.host, '3 nodes up');
  assert.equal(rack.report.storage, 'Mounted');
  assert.match(rack.failure, /uplink/);
});

test('the MS-01 hosts all three nodes, independently of the NAS', () => {
  const hostOff = rackStatus({ ...online, host: false });
  assert.equal(hostOff.report.host, '0 nodes up');
  assert.equal(hostOff.storage, true);
  assert.equal(hostOff.report.storage, 'Online');
  assert.match(hostOff.failure, /MS-01/);
  const storageOff = rackStatus({ ...online, storage: false });
  assert.equal(storageOff.report.host, '3 nodes up');
  assert.equal(storageOff.report.storage, 'Offline');
  assert.match(storageOff.failure, /NAS/);
});

test('on battery, the host and storage stop before the network switch', () => {
  const onBattery = battery => rackStatus({ ...online, mains: false, battery });
  const running = onBattery(60);
  assert.equal(running.power, 'battery');
  assert.equal(running.failure, '');
  const low = onBattery(20);
  assert.equal(low.host, false);
  assert.equal(low.storage, false);
  assert.equal(low.report.uplink, 'Connected');
  assert.match(low.failure, /power/);
  const drained = onBattery(0);
  assert.equal(drained.power, 'off');
  assert.equal(drained.report.uplink, 'No power');
  assert.equal(drained.report.host, 'No power');
  assert.equal(drained.report.storage, 'No power');
  assert.match(drained.failure, /power/);
});

test('a power cycle preserves disconnected devices and suggests the next repair', () => {
  const rack = { mains: false, battery: 0, uplink: false, host: false, storage: false };
  assert.match(rackStatus(rack).failure, /power/);
  rack.mains = true;
  assert.match(rackStatus(rack).failure, /uplink/);
  rack.uplink = true;
  assert.match(rackStatus(rack).failure, /MS-01/);
  rack.host = true;
  assert.match(rackStatus(rack).failure, /NAS/);
  rack.storage = true;
  assert.equal(rackStatus(rack).failure, '');
  assert.equal(rackStatus(rack).report.storage, 'Mounted');
});

test('the scope draws distinct patterns for each setting within the screen', () => {
  const signals = new Set();
  for (const shape of ['sine', 'square', 'triangle']) {
    for (let rate = 1; rate <= 8; rate++) {
      for (let gain = 1; gain <= 5; gain++) {
        const path = trace({shape, rate, gain});
        signals.add(path);
        const samples = path.slice(1).split('L').map(point => Number(point.split(' ')[1]));
        assert.equal(samples.length, 501);
        assert.ok(samples.every(y => y >= 90 - 15 * gain && y <= 90 + 15 * gain));
        assert.equal(samples.filter((v, i) => v > 90 && samples[i-1] <= 90).length, rate);
      }
    }
  }
  assert.equal(signals.size, 3 * 8 * 5);
});

test('the movie launches, lands, and can rewind to the countdown', () => {
  const start = flight(0);
  assert.equal(start.flame, 0);
  assert.equal(start.heart, 0);
  const cruise = flight(7);
  assert.ok(cruise.flame > 0 && cruise.y < start.y && cruise.ground > 450);
  const landed = flight(12.5);
  assert.equal(landed.flame, 0);
  assert.equal(landed.y, start.y);
  assert.equal(landed.moon, 0);
  const end = flight(16);
  assert.ok(end.friend < landed.friend);
  assert.equal(end.heart, 1);
  assert.deepEqual(flight(0), start);
});

test('the five hearts open a shareable five-note melody', () => {
  const pattern = decode(familyLoop);
  assert.equal(encode(pattern), familyLoop);
  const notes = pattern.rows.slice(0, 6).flatMap(row => [...row.toString(2)].filter(bit => bit === '1'));
  assert.equal(notes.length, 5);
  assert.deepEqual(parseSeat('night-rain-' + familyLoop).loop, pattern);
});

test('all 32 goodbye routes finish and only one beats the ten minute challenge', () => {
  const endings = new Set();
  const quick = [];
  for (let n = 0; n < 32; n++) {
    const path = [];
    let scene = visit(path);
    for (let i = 0; i < 5; i++) {
      assert.equal(scene.done, false);
      assert.equal(scene.choices.length, 2);
      assert.ok(scene.text);
      path.push((n >> i) & 1);
      const next = visit(path);
      assert.ok(next.minutes > scene.minutes);
      scene = next;
    }
    assert.equal(scene.done, true);
    endings.add(scene.name);
    if (scene.minutes <= 10) quick.push(scene.minutes);
    if (scene.text.includes('extra screw')) assert.equal(path[1], 0);
  }
  assert.equal(endings.size, 4);
  assert.deepEqual(quick, [7]);
});

test('daily boards are repeatable, unsolved, and solvable by rotation alone', () => {
  assert.deepEqual(puzzle(20261222), puzzle(20261222));
  assert.notDeepEqual(puzzle(20261222), puzzle(20261223));
  for (let seed = 0; seed < 1000; seed++) {
    const { start, solution } = puzzle(seed);
    assert.equal(start.length, total);
    assert.ok(powered(start).size < total);
    assert.equal(powered(solution).size, total);
    start.forEach((tile,i) => {
      const turns = [tile];
      for (let j = 1; j < 4; j++) turns.push(rotate(turns[j-1]));
      assert.ok(turns.includes(solution[i]));
      assert.equal(rotate(turns[3]), tile);
    });
  }
});

test('power requires a two-way connection and stops at the board edge', () => {
  const board = Array(total).fill(0);
  board[center] = 2;
  board[center+1] = 2;
  assert.equal(powered(board).size, 1);
  for (let i = center+1; i <= center+size; i++) board[i] = 10;
  assert.deepEqual([...powered(board)], [center, center+1, center+2]);
});

test('loop links preserve all eight steps and reject unsupported notes or settings', () => {
  for (const bpm of [52, 76, 144]) {
    for (const tone of [0, 1, 2]) {
      const loop = { bpm, tone, rows: [0,1,2,8,15,128,254,255] };
      assert.deepEqual(decode(encode(loop)), loop);
      assert.deepEqual(parseSeat('dusk-snow-' + encode(loop)), { light: 'dusk', sky: 'snow', station: loopStation, loop });
    }
  }
  for (const value of [null, '', '510100', '0'.repeat(20), '9101'+'f'.repeat(16), '5103'+'f'.repeat(16), 'z'.repeat(20)]) {
    assert.equal(decode(value), undefined);
  }
});

test('window links accept only known weather, light, and music combinations', () => {
  assert.equal(parseSeat('day-cloud-1').station, 0);
  assert.equal(stations[parseSeat('day-clear-2').station].name, 'River Market');
  assert.equal(stations[parseSeat('night-fireworks-3').station].name, 'Window seat');
  assert.equal(parseSeat('night-rain-loop'), undefined);
  for (const value of ['day-fireworks-1', 'day-clear-0', 'dusk-rain-4', 'night-rain-1-extra', 'night-rain-'+'0'.repeat(20), 'a-b-c']) {
    assert.equal(parseSeat(value), undefined);
  }
});

test('every radio preset has a unique window link independent of its dial number', () => {
  assert.equal(stations[loopStation].name, 'Your loop');
  assert.equal(stations[rainStation].name, 'Window seat');
  assert.equal(stations[parseSeat('day-clear-1').station].name, 'West Bottoms');
  assert.equal(stations[parseSeat('night-clear-strawberry-hill').station].name, 'Strawberry Hill');
  assert.equal(dialNumber(9), '10');
  for (const [index, station] of stations.entries()) {
    const key = index === loopStation ? familyLoop : station.key;
    assert.equal(parseSeat('dusk-rain-' + key).station, index);
  }
  assert.equal(new Set(songs.map(s => s.name)).size, songs.length);
});

test('the radio serves distinct full songs with accurate seek times', () => {
  const tracks = new Set();
  for (const song of songs) {
    const audio = readFileSync(new URL('../public' + song.url, import.meta.url));
    // The offline mix exports constant 128 kbps MP3s with frame counts in the Info tag.
    const info = audio.indexOf('Info');
    assert.ok(info > 0 && info < 1024, song.url);
    const duration = audio.readUInt32BE(info + 8) * 1152 / 32000;
    assert.ok(duration >= 120 && Math.abs(duration - song.duration) < 1, song.title);
    assert.ok(Math.abs(audio.length / 16000 - duration) < 1, song.url);
    tracks.add(audio.subarray(16000, 16256).toString('hex'));
  }
  assert.equal(tracks.size, songs.length);
});
