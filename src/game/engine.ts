import type {
  BrushSizeId,
  ColoringPage,
  GameScreen,
  Point2D,
  ProgressMap,
  SavedArtwork,
  ToolId,
  ToolMeta,
} from './types';

export const CANVAS_LOGICAL_SIZE = 600;
export const TRACE_COMPLETE_THRESHOLD = 0.94;
export const REGION_COMPLETE_THRESHOLD = 0.78;
export const STORAGE_KEY_PROGRESS = 'color_draw_asmr_progress_v1';
export const STORAGE_KEY_AUDIO = 'color_draw_asmr_audio_v1';

export const TOOLS: ToolMeta[] = [
  { id: 'marker', label: 'Marker', shortRole: 'Smooth felt tip', baseRadius: 20, opacity: 0.92 },
  { id: 'pencil', label: 'Pencil', shortRole: 'Toothy grain', baseRadius: 11, opacity: 0.74 },
  { id: 'crayon', label: 'Crayon', shortRole: 'Soft wax texture', baseRadius: 17, opacity: 0.85 },
  { id: 'watercolor', label: 'Watercolor', shortRole: 'Airy soft wash', baseRadius: 28, opacity: 0.44 },
  { id: 'glitter', label: 'Glitter', shortRole: 'Shimmer flecks', baseRadius: 16, opacity: 0.9 },
  { id: 'bucket', label: 'Fill', shortRole: 'One-tap wash', baseRadius: 24, opacity: 1 },
  { id: 'eraser', label: 'Eraser', shortRole: 'Lift pigment', baseRadius: 22, opacity: 1 },
];

export const BRUSH_SIZE_MULTIPLIER: Record<BrushSizeId, number> = {
  sm: 0.62,
  md: 1.0,
  lg: 1.55,
};

export function getToolMeta(id: ToolId): ToolMeta {
  return TOOLS.find((t) => t.id === id) ?? TOOLS[0];
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function distanceBetween(a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.hypot(dx, dy);
}

/**
 * Generates evenly spaced points between two pointer positions using quadratic interpolation
 * so rapid mouse/touch sweeps stay silky smooth with zero dotted gaps.
 */
export function interpolateSegment(
  from: Point2D,
  to: Point2D,
  stepSize = 3.5,
  control?: Point2D
): Point2D[] {
  const safeStep = Math.max(1, stepSize);
  const approxLength = control
    ? distanceBetween(from, control) + distanceBetween(control, to)
    : distanceBetween(from, to);

  if (approxLength < 0.001) {
    return [{ x: to.x, y: to.y }];
  }

  const steps = Math.max(1, Math.ceil(approxLength / safeStep));
  const out: Point2D[] = [];

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (control) {
      const inv = 1 - t;
      out.push({
        x: inv * inv * from.x + 2 * inv * t * control.x + t * t * to.x,
        y: inv * inv * from.y + 2 * inv * t * control.y + t * t * to.y,
      });
    } else {
      out.push({
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      });
    }
  }
  return out;
}

/**
 * Applies gentle midpoint smoothing to a raw stroke path.
 */
export function smoothStrokePoints(raw: Point2D[]): Point2D[] {
  if (raw.length <= 2) return raw.map((p) => ({ x: p.x, y: p.y }));
  const result: Point2D[] = [{ x: raw[0].x, y: raw[0].y }];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = raw[i - 1];
    const curr = raw[i];
    const next = raw[i + 1];
    result.push({
      x: (prev.x + curr.x * 2 + next.x) * 0.25,
      y: (prev.y + curr.y * 2 + next.y) * 0.25,
    });
  }
  result.push({ x: raw[raw.length - 1].x, y: raw[raw.length - 1].y });
  return result;
}

/**
 * Computes responsive brush radius with gentle speed-based calligraphic taper.
 */
export function computeBrushRadius(
  toolId: ToolId,
  sizeId: BrushSizeId,
  velocityPxPerMs: number
): number {
  const meta = getToolMeta(toolId);
  const mult = BRUSH_SIZE_MULTIPLIER[sizeId];
  const base = meta.baseRadius * mult;
  const v = clamp(velocityPxPerMs, 0, 2.2);
  // Subtle natural compression as hand moves faster (like a real felt tip/pencil)
  const taper = toolId === 'watercolor' ? 1 + v * 0.08 : 1 - v * 0.14;
  return clamp(base * taper, 3.5, 64);
}

/**
 * Computes tilt angle in degrees for the live illustrated tool cursor based on stroke motion.
 */
export function computeCursorTilt(dx: number, dy: number, pressed: boolean): number {
  const horizontalBias = clamp(dx * 1.4, -18, 18);
  const verticalBias = clamp(dy * 0.35, -6, 6);
  const baseRest = pressed ? -8 : -16;
  return clamp(baseRest + horizontalBias + verticalBias, -38, 22);
}

/**
 * Advances trace progress smoothly from pointer travel distance relative to total guide length.
 */
export function advanceTraceProgress(
  currentProgress: number,
  travelDistance: number,
  totalGuideLength: number
): number {
  const safeTotal = Math.max(120, totalGuideLength);
  const safeDist = Math.max(0, travelDistance);
  // Slightly generous gain factor so tracing feels effortless & satisfying
  const next = currentProgress + (safeDist * 1.25) / safeTotal;
  return next >= TRACE_COMPLETE_THRESHOLD ? 1 : clamp(next, 0, 1);
}

export function isRegionComplete(coverageRatio: number): boolean {
  return clamp(coverageRatio, 0, 1) >= REGION_COMPLETE_THRESHOLD;
}

export function calculatePageProgress(
  completedCount: number,
  totalRegions: number
): number {
  if (totalRegions <= 0) return 0;
  return Math.round((clamp(completedCount, 0, totalRegions) / totalRegions) * 100);
}

export function calculateStars(
  completedCount: number,
  totalRegions: number,
  didTrace: boolean
): number {
  if (totalRegions <= 0) return 1;
  const ratio = completedCount / totalRegions;
  if (ratio >= 0.99 && didTrace) return 3;
  if (ratio >= 0.7) return 2;
  return ratio >= 0.3 ? 1 : 0;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toLowerCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '#' + cleaned.toLowerCase();
  }
  return '#3d6b59';
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function adjustHexBrightness(hex: string, delta: number): string {
  const { r, g, b } = hexToRgb(hex);
  const rr = Math.round(clamp(r + delta, 0, 255));
  const gg = Math.round(clamp(g + delta, 0, 255));
  const bb = Math.round(clamp(b + delta, 0, 255));
  return (
    '#' +
    [rr, gg, bb].map((v) => v.toString(16).padStart(2, '0')).join('')
  );
}

/**
 * Maps internal GameScreen enum to the canonical `document.body.dataset.state` attribute.
 */
export function screenToBodyState(screen: GameScreen): string {
  switch (screen) {
    case 'title':
      return 'title';
    case 'library':
      return 'library';
    case 'playing':
      return 'playing';
    case 'paused':
      return 'paused';
    case 'gameover':
      return 'gameover';
  }
}

export function parseProgressMap(raw: string | null): ProgressMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: ProgressMap = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const item = val as Partial<SavedArtwork>;
      if (typeof item.pageId !== 'string') continue;
      clean[key] = {
        pageId: item.pageId,
        completed: Boolean(item.completed),
        stars: clamp(Number(item.stars) || 0, 0, 3),
        progress: clamp(Number(item.progress) || 0, 0, 100),
        regionsCompleted: Math.max(0, Math.floor(Number(item.regionsCompleted) || 0)),
        totalRegions: Math.max(0, Math.floor(Number(item.totalRegions) || 0)),
        timeSeconds: Math.max(0, Math.floor(Number(item.timeSeconds) || 0)),
        completedAt: Number(item.completedAt) || 0,
        thumbnailUrl: typeof item.thumbnailUrl === 'string' ? item.thumbnailUrl : undefined,
      };
    }
    return clean;
  } catch {
    return {};
  }
}

export function loadProgressMap(): ProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    return parseProgressMap(window.localStorage.getItem(STORAGE_KEY_PROGRESS));
  } catch {
    return {};
  }
}

export function saveProgressMap(map: ProgressMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(map));
  } catch {
    // Gracefully handle quota errors by saving metadata without large thumbnails
    try {
      const slim: ProgressMap = {};
      for (const [k, v] of Object.entries(map)) {
        slim[k] = { ...v, thumbnailUrl: undefined };
      }
      window.localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(slim));
    } catch {
      // Ignore storage unavailable
    }
  }
}

export function getNextPage(pages: ColoringPage[], currentId: string): ColoringPage {
  const idx = pages.findIndex((p) => p.id === currentId);
  if (idx < 0 || idx === pages.length - 1) return pages[0];
  return pages[idx + 1];
}

export function getCompletedPageCount(map: ProgressMap): number {
  return Object.values(map).filter((entry) => entry.completed).length;
}

export function getTotalStars(map: ProgressMap): number {
  return Object.values(map).reduce((sum, entry) => sum + entry.stars, 0);
}
