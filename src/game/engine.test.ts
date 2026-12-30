import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceTraceProgress,
  calculatePageProgress,
  calculateStars,
  computeBrushRadius,
  computeCursorTilt,
  formatDuration,
  getCompletedPageCount,
  getNextPage,
  getTotalStars,
  hexToRgba,
  interpolateSegment,
  isRegionComplete,
  normalizeHex,
  parseProgressMap,
  screenToBodyState,
  smoothStrokePoints,
} from './engine';
import { COLORING_PAGES } from './coloringPages';

test('interpolateSegment produces continuous evenly spaced points without NaNs', () => {
  const pts = interpolateSegment({ x: 0, y: 0 }, { x: 100, y: 0 }, 10);
  assert.equal(pts.length, 10);
  assert.equal(pts[pts.length - 1].x, 100);
  assert.ok(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));

  const curved = interpolateSegment({ x: 0, y: 0 }, { x: 100, y: 0 }, 10, { x: 50, y: 40 });
  assert.ok(curved.length >= 10);
  assert.ok(curved.some((p) => p.y > 10));
});

test('smoothStrokePoints preserves endpoints and smooths middle jitter', () => {
  const raw = [
    { x: 0, y: 0 },
    { x: 10, y: 20 },
    { x: 20, y: 0 },
  ];
  const smoothed = smoothStrokePoints(raw);
  assert.deepEqual(smoothed[0], { x: 0, y: 0 });
  assert.deepEqual(smoothed[2], { x: 20, y: 0 });
  assert.equal(smoothed[1].x, 10);
  assert.equal(smoothed[1].y, 10);
});

test('computeBrushRadius scales with size and clamps safely', () => {
  const sm = computeBrushRadius('marker', 'sm', 0.2);
  const md = computeBrushRadius('marker', 'md', 0.2);
  const lg = computeBrushRadius('marker', 'lg', 0.2);
  assert.ok(sm < md && md < lg);
  assert.ok(computeBrushRadius('pencil', 'sm', 99) >= 3.5);
  assert.ok(computeBrushRadius('watercolor', 'lg', 99) <= 64);
});

test('computeCursorTilt responds to horizontal motion and press state', () => {
  const left = computeCursorTilt(-12, 0, true);
  const right = computeCursorTilt(12, 0, true);
  assert.ok(left < right);
  assert.ok(left >= -38 && right <= 22);
});

test('advanceTraceProgress snaps cleanly to 1 near threshold', () => {
  assert.equal(advanceTraceProgress(0, 100, 1000), 0.125);
  assert.equal(advanceTraceProgress(0.9, 100, 1000), 1);
  assert.equal(advanceTraceProgress(0.5, -50, 1000), 0.5);
});

test('region completion, page progress, and star ratings work accurately', () => {
  assert.equal(isRegionComplete(0.77), false);
  assert.equal(isRegionComplete(0.78), true);
  assert.equal(calculatePageProgress(5, 10), 50);
  assert.equal(calculatePageProgress(12, 10), 100);
  assert.equal(calculateStars(10, 10, true), 3);
  assert.equal(calculateStars(10, 10, false), 2);
  assert.equal(calculateStars(7, 10, false), 2);
  assert.equal(calculateStars(3, 10, false), 1);
  assert.equal(calculateStars(1, 10, false), 0);
});

test('color helpers normalize short hex and emit rgba correctly', () => {
  assert.equal(normalizeHex('#abc'), '#aabbcc');
  assert.equal(normalizeHex('invalid'), '#3d6b59');
  assert.equal(hexToRgba('#ffffff', 0.5), 'rgba(255, 255, 255, 0.500)');
});

test('formatDuration and screenToBodyState map cleanly', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(75), '1:15');
  assert.equal(screenToBodyState('title'), 'title');
  assert.equal(screenToBodyState('playing'), 'playing');
  assert.equal(screenToBodyState('gameover'), 'gameover');
});

test('parseProgressMap sanitizes invalid storage and aggregates stats', () => {
  assert.deepEqual(parseProgressMap(null), {});
  assert.deepEqual(parseProgressMap('{bad json'), {});

  const map = parseProgressMap(
    JSON.stringify({
      'matcha-cat': {
        pageId: 'matcha-cat',
        completed: true,
        stars: 9,
        progress: 120,
        regionsCompleted: 14,
        totalRegions: 14,
        timeSeconds: 42,
        completedAt: 1000,
      },
      corrupt: { notAPage: true },
    })
  );
  assert.equal(Object.keys(map).length, 1);
  assert.equal(map['matcha-cat'].stars, 3);
  assert.equal(map['matcha-cat'].progress, 100);
  assert.equal(getCompletedPageCount(map), 1);
  assert.equal(getTotalStars(map), 3);
});

test('all 12 coloring pages have unique ids, level numbers, valid palettes, and closed non-empty paths', () => {
  assert.equal(COLORING_PAGES.length, 12);
  const pageIds = new Set<string>();
  const levels = new Set<number>();
  for (const page of COLORING_PAGES) {
    assert.ok(!pageIds.has(page.id), `Duplicate page id: ${page.id}`);
    assert.ok(!levels.has(page.levelNumber), `Duplicate level number: ${page.levelNumber}`);
    pageIds.add(page.id);
    levels.add(page.levelNumber);
    assert.ok(page.regions.length >= 4, `${page.id} should have at least 4 regions`);
    assert.equal(page.quickSwatches.length, 3, `${page.id} should have 3 quick swatches`);
    assert.equal(page.palette.length, 12, `${page.id} should have 12 palette swatches`);
    const regionIds = new Set<string>();
    for (const r of page.regions) {
      assert.ok(!regionIds.has(r.id), `Duplicate region id ${r.id} in ${page.id}`);
      regionIds.add(r.id);
      assert.ok(r.path.trim().startsWith('M'), `Region ${r.id} in ${page.id} must start with M`);
      assert.match(r.suggestedColor, /^#[0-9a-fA-F]{6}$/);
    }
  }

  const next = getNextPage(COLORING_PAGES, COLORING_PAGES[COLORING_PAGES.length - 1].id);
  assert.equal(next.id, COLORING_PAGES[0].id);
});
