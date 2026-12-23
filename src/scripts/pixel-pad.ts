import { paintBookmark, type shelf } from '../data/shelf';

const storageKey = 'kyle.wallpaper';

export function pixelPad(done: (applied: boolean) => void) {
  const pad = document.querySelector<HTMLCanvasElement>('#pad')!;
  const screen = document.querySelector<HTMLCanvasElement>('#wallpaper')!;
  const display = screen.getContext('2d')!;
  const pen = pad.getContext('2d', { willReadFrequently: true })!;
  const colors = [...document.querySelectorAll<HTMLButtonElement>('[data-color]')];
  const undo = document.querySelector<HTMLButtonElement>('#undo')!;
  const history: ImageData[] = [];
  const { width, height } = pad;
  let color = colors[5].dataset.color!;
  let x = 0, y = 0;
  let drawing = false;
  let cursor: ImageData | undefined;
  let edited = false;
  let wallpaperChanged = false;

  function fill() {
    pen.fillStyle = colors[0].dataset.color!;
    pen.fillRect(0, 0, width, height);
  }
  function removeCursor() {
    if (cursor) pen.putImageData(cursor, x, y);
    cursor = undefined;
  }
  function remember() {
    edited = true;
    removeCursor();
    history.push(pen.getImageData(0, 0, width, height));
    if (history.length > 48) history.shift();
    undo.disabled = false;
  }
  function paint(a: number, b: number) {
    pen.fillStyle = color;
    pen.fillRect(a, b, 1, 1);
  }
  function stroke(e: PointerEvent) {
    const rect = pad.getBoundingClientRect();
    const a = Math.max(0, Math.min(width - 1, Math.floor((e.clientX - rect.left) * width / rect.width)));
    const b = Math.max(0, Math.min(height - 1, Math.floor((e.clientY - rect.top) * height / rect.height)));
    if (drawing) {
      const count = Math.max(Math.abs(a - x), Math.abs(b - y));
      for (let i = 1; i < count; i++) paint(Math.round(x + (a-x)*i/count), Math.round(y + (b-y)*i/count));
    }
    x = a;
    y = b;
    paint(x, y);
  }
  pad.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pad.setPointerCapture(e.pointerId);
    remember();
    stroke(e);
    drawing = true;
  };
  pad.onpointermove = e => { if (e.isPrimary && drawing) stroke(e); };
  pad.onlostpointercapture = () => { drawing = false; };
  pad.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) return;
    e.preventDefault();
    removeCursor();
    if (e.key === ' ') { remember(); paint(x,y); return; }
    if (e.key === 'ArrowRight') x = (x + 1) % width;
    if (e.key === 'ArrowLeft') x = (x + width - 1) % width;
    if (e.key === 'ArrowUp') y = (y + height - 1) % height;
    if (e.key === 'ArrowDown') y = (y + 1) % height;
    cursor = pen.getImageData(x,y,1,1);
    pen.fillStyle = cursor.data[0] > 127 ? 'black' : 'white';
    pen.fillRect(x,y,1,1);
  };
  pad.onblur = removeCursor;
  colors.forEach(button => button.onclick = () => {
    colors.forEach(c => c.setAttribute('aria-pressed', String(c === button)));
    color = button.dataset.color!;
  });
  undo.disabled = true;
  undo.onclick = () => {
    const previous = history.pop();
    if (previous) pen.putImageData(previous, 0, 0);
    undo.disabled = !history.length;
  };
  document.getElementById('clear')!.onclick = () => { remember(); fill(); };
  document.getElementById('apply')!.onclick = () => {
    wallpaperChanged = true;
    removeCursor();
    display.drawImage(pad, 0, 0);
    try { localStorage.setItem(storageKey, pad.toDataURL()); } catch { /* Session only. */ }
    done(true);
  };
  document.getElementById('reset')!.onclick = () => {
    wallpaperChanged = true;
    display.clearRect(0, 0, width, height);
    try { localStorage.removeItem(storageKey); } catch { /* Session only. */ }
    done(false);
  };

  fill();
  const cat = [
    '22       22', '2822   2282', '28822222882', '28888888882',
    '28888888882', '28228882282', '28888888882', '22888588822', ' 222222222 ',
  ];
  cat.forEach((row,b) => [...row].forEach((ch,a) => {
    if (ch === ' ') return;
    pen.fillStyle = colors[Number(ch)].dataset.color!;
    pen.fillRect(a+10,b+4,1,1);
  }));
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved?.startsWith('data:image/png;base64,')) {
      const bitmap = new Image();
      bitmap.onload = () => {
        if (wallpaperChanged) return;
        if (!edited) pen.drawImage(bitmap, 0, 0);
        display.drawImage(bitmap, 0, 0);
      };
      bitmap.src = saved;
    }
  } catch { /* Session only. */ }
  return (book: typeof shelf[number]) => {
    remember();
    paintBookmark(pen, book);
  };
}
