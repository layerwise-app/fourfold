import { config } from '~/config';
import { type Day, longDay } from '~/game/calendar';
import { type Mark, hintLine, resultLine, shareText } from '~/game/share';
import type { PrintFamily } from '~/prints/types';
import { canvasOf } from '~/cloth/paint';
import { markShapes } from './CreaseDrawing';

/** Draws the result as a square picture and shares or saves it. */
export async function sharePicture(r: {
  day: Day;
  count: number;
  best: number;
  hints: number;
  mark: Mark;
  colors: PrintFamily['colors'];
  address: string;
}): Promise<'shared' | 'saved'> {
  const { serif, sans } = config.fonts;
  await Promise.all([
    document.fonts.load(`700 80px ${serif}`),
    document.fonts.load(`400 40px ${sans}`)
  ]);
  const size = 1200;
  const [canvas, g] = canvasOf(size, size);
  const { table, light, ink, quiet } = config.colors;
  const glow = g.createLinearGradient(0, 0, size, size);
  glow.addColorStop(0, light);
  glow.addColorStop(1, table);
  g.fillStyle = glow;
  g.fillRect(0, 0, size, size);

  const art = 660;
  const left = (size - art) / 2;
  const top = 220;
  g.save();
  g.shadowColor = 'rgba(25,30,20,0.35)';
  g.shadowBlur = 34;
  g.shadowOffsetX = 10;
  g.shadowOffsetY = 16;
  g.fillStyle = r.colors[0];
  g.fillRect(left, top, art, art);
  g.restore();
  for (const s of markShapes(r.mark, r.colors)) {
    g.fillStyle = s.color;
    g.fillRect(
      Math.round(left + (s.x * art) / 100),
      Math.round(top + (s.y * art) / 100),
      Math.ceil((s.w * art) / 100),
      Math.ceil((s.h * art) / 100)
    );
  }
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.font = `700 76px ${serif}`;
  g.fillText(config.name, size / 2, 128);
  g.font = `400 44px ${serif}`;
  g.fillText(longDay(r.day), size / 2, 996);
  g.font = `500 36px ${sans}`;
  g.fillStyle = quiet;
  g.fillText(
    `${resultLine(r.count, r.best)}${r.hints ? `, ${hintLine(r.hints)}` : ''}`,
    size / 2,
    1064
  );

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png')
  );
  const file = new File([blob], `fourfold-${r.day}.png`, { type: 'image/png' });
  const data = { files: [file], text: shareText(r.day, r.count, r.best, r.hints, r.address) };
  if (navigator.canShare?.(data) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return 'saved';
}
