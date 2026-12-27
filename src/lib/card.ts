import type { Character, Message } from '../../shared/types.js';

function wrap(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  const seg = new Intl.Segmenter();
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (g.measureText(next).width <= width) { line = next; continue; }
      if (line) lines.push(line);
      line = '';
      // Break very long words on grapheme boundaries so Tamil letters stay whole.
      for (const { segment } of seg.segment(word)) {
        if (g.measureText(line + segment).width > width) { lines.push(line); line = segment; } else line += segment;
      }
    }
    lines.push(line);
  }
  return lines;
}

export async function makeCard(m: Message, ch: Character): Promise<Blob> {
  await document.fonts.ready;
  const W = 1080, pad = 90, lh = 62, font = '38px "Plus Jakarta Sans", "Noto Sans Tamil", sans-serif';
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const lines = wrap(probe, m.text, W - pad * 2 - 60);
  const boxH = lines.length * lh + 90, H = Math.max(1350, boxH + 470);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, ch.colors[0]); grad.addColorStop(1, ch.colors[1]);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(2,6,23,.45)'; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.fillStyle = '#fff';
  g.font = '96px sans-serif'; g.fillText(ch.emoji, W / 2, 160);
  g.font = '600 56px Fraunces, "Noto Serif Tamil", serif'; g.fillText(m.characterName, W / 2, 260, W - pad * 2);
  const top = (H - boxH) / 2 + 40;
  g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(pad, top, W - pad * 2, boxH, 44); g.fill();
  g.textAlign = 'left'; g.fillStyle = '#0f172a'; g.font = font;
  lines.forEach((l, i) => g.fillText(l, pad + 30, top + 80 + i * lh));
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '28px sans-serif';
  g.fillText('AI-generated roleplay · Not a real message', W / 2, H - 95);
  g.fillText('PersonaMessage AI · ' + location.host, W / 2, H - 50);
  return new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error('Could not create image'))), 'image/png'));
}

export function download(blob: Blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'personamessage.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
