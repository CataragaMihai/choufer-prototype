// Moldovan licence plate (EU size 520 x 112 mm): white plate, black characters,
// blue band on the left with the Moldovan flag and "MD". Numbers are invented (CHF = Choufer).
import { CanvasTexture, SRGBColorSpace } from 'three';

export function makePlateTexture(text, anisotropy = 4) {
  const W = 1040, H = 224, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // plate body + black rim
  g.fillStyle = '#121212'; rr(0, 0, W, H, 22); g.fill();
  g.fillStyle = '#f6f6f2'; rr(7, 7, W - 14, H - 14, 17); g.fill();
  // blue band
  const bw = 92;
  g.fillStyle = '#0b3d91'; rr(7, 7, bw, H - 14, [17, 0, 0, 17]); g.fill();
  // flag: blue / yellow / red, with a small brown-gold emblem dot on yellow
  const fx = 7 + (bw - 66) / 2, fy = 34, fw = 66, fh = 44;
  [['#0046ae', 0], ['#ffd200', 1], ['#cc092f', 2]].forEach(([col, k]) => { g.fillStyle = col; g.fillRect(fx + k * fw / 3, fy, fw / 3 + 0.5, fh); });
  g.fillStyle = '#8a6a1f'; g.beginPath(); g.ellipse(fx + fw / 2, fy + fh / 2, 6, 8, 0, 0, Math.PI * 2); g.fill();
  // MD
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '700 56px "DIN Alternate", "DIN Condensed", "Arial Narrow", Arial, sans-serif';
  g.fillText('MD', 7 + bw / 2, H - 42);
  // registration
  g.fillStyle = '#111111';
  g.font = '700 168px "DIN Condensed", "DIN Alternate", "Arial Narrow", "Roboto Condensed", Arial, sans-serif';
  g.textBaseline = 'middle';
  const cx = 7 + bw + (W - 14 - bw) / 2;
  const tw = g.measureText(text).width, maxW = W - bw - 70;
  if (tw > maxW) { g.save(); g.translate(cx, H / 2 + 8); g.scale(maxW / tw, 1); g.fillText(text, 0, 0); g.restore(); }
  else g.fillText(text, cx, H / 2 + 8);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = anisotropy;
  return t;
}
