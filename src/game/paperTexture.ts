let cachedGrainCanvas: HTMLCanvasElement | null = null;

/**
 * Generates a subtle tileable cold-press cotton sketchbook paper texture once
 * so strokes and sheets feel genuinely tactile instead of flat digital white.
 */
export function getPaperGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedGrainCanvas) return cachedGrainCanvas;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Deterministic pseudo-random cotton tooth grain
  let seed = 13379;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < data.length; i += 4) {
    const n = rand();
    const shade = n > 0.5 ? 255 : 196;
    const alpha = Math.floor(Math.abs(n - 0.5) * 18);
    data[i] = shade;
    data[i + 1] = shade - 3;
    data[i + 2] = shade - 9;
    data[i + 3] = alpha;
  }
  ctx.putImageData(img, 0, 0);

  // Subtle fine paper fibers
  ctx.strokeStyle = 'rgba(130, 112, 92, 0.045)';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const angle = rand() * Math.PI * 2;
    const len = 4 + rand() * 9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  cachedGrainCanvas = canvas;
  return canvas;
}
